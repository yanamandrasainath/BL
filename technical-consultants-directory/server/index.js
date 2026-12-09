const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');

const {
  TIERS,
  MEMBERSHIP_PLANS,
  HOMEPAGE_FEATURED_ADDON_USD,
  CATEGORY_TREE,
  USD_TO_INR_RATE,
  getUnlockedMaxTier,
  getPlanByCode
} = require('./constants');
const {
  db,
  parseJson,
  logEmail,
  sendAdminEmail,
  createNotification,
  getAvailableSlotsForDate,
  recalculateConsultantRating,
  isWithin30DayShowcase,
  getEmailBranding
} = require('./db');
const { seedDatabaseIfEmpty, ensureClientDashboardSeeds, ensureAdminSeeds } = require('./seed');
const { signToken, optionalAuth, requireAuth, requireRole } = require('./auth');
const { runRenewalAndDowngradeCycle, runScheduledEmailSweep } = require('./automation');
const { handleChatTurn, createLeadFromChatbot } = require('./chatbot');
const { renderEmailTemplate } = require('./emailTemplates');
const clientRoutes = require('./clientRoutes');
const expertRoutes = require('./expertRoutes');
const adminRoutes = require('./adminRoutes');

seedDatabaseIfEmpty();
ensureClientDashboardSeeds();
ensureAdminSeeds();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

function formatConsultantRow(row) {
  if (!row) return null;
  const tierMeta = TIERS[row.tier] || TIERS[1];
  const unlockedMaxTier = getUnlockedMaxTier(row.completed_projects || 0);
  const within30d = isWithin30DayShowcase(row.registered_at);
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    email: row.email,
    slug: row.slug,
    headline: row.headline,
    roleType: row.role_type,
    bio: row.bio,
    experience: row.experience || '',
    documentationStandards: row.documentation_standards,
    mainCategory: row.main_category,
    subCategories: parseJson(row.sub_categories, []),
    subSubCategories: parseJson(row.sub_sub_categories, []),
    skills: parseJson(row.skills, []),
    languagesSpoken: parseJson(row.languages_spoken, ['English']),
    locationCity: row.location_city,
    locationCountry: row.location_country,
    timezone: row.timezone,
    hourlyMin: row.hourly_min,
    hourlyMax: row.hourly_max,
    consultationFee: row.consultation_fee,
    githubUrl: row.github_url,
    linkedinUrl: row.linkedin_url,
    profileVerified: Boolean(row.profile_verified && row.github_url && row.linkedin_url),
    completedProjects: row.completed_projects,
    unlockedMaxTier,
    tier: row.tier,
    tierName: tierMeta.name,
    tierBadge: tierMeta.badgeLabel,
    badgeTone: tierMeta.badgeTone,
    directChatEnabled: tierMeta.directChatEnabled,
    leadUnlockFeeUsd: tierMeta.leadUnlockFeeUsd,
    planCode: row.plan_code,
    homepageFeatured: Boolean(row.homepage_featured),
    within30DayShowcase: within30d,
    subscriptionStatus: row.subscription_status,
    accountStatus: row.account_status,
    subscriptionExpiresAt: row.subscription_expires_at,
    registeredAt: row.registered_at,
    weeklySchedule: parseJson(row.weekly_schedule, {}),
    avgRating: row.avg_rating,
    reviewCount: row.review_count,
    avatarInitials: row.avatar_initials
  };
}

// --- Metadata ---
app.get('/api/meta', (_req, res) => {
  res.json({
    tiers: TIERS,
    plans: MEMBERSHIP_PLANS,
    homepageFeaturedAddonUsd: HOMEPAGE_FEATURED_ADDON_USD,
    categoryTree: CATEGORY_TREE,
    usdToInrRate: USD_TO_INR_RATE,
    gateways: {
      stripeKeyConfigured: Boolean(process.env.STRIPE_PUBLISHABLE_KEY),
      razorpayKeyConfigured: Boolean(process.env.RAZORPAY_KEY_ID),
      anthropicConfigured: Boolean(process.env.ANTHROPIC_API_KEY)
    }
  });
});

// --- Auth ---
app.post('/api/auth/register', (req, res) => {
  const {
    name,
    email,
    password,
    confirmPassword,
    role = 'client',
    country = 'US',
    timezone = 'America/New_York',
    company = '',
    projectDescription = '',
    skills = [],
    completedProjects = 0,
    experience = ''
  } = req.body || {};

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  if (confirmPassword !== undefined && String(password) !== String(confirmPassword)) {
    return res.status(400).json({ error: 'Password and confirm password do not match.' });
  }
  const safeRole = role === 'consultant' ? 'consultant' : 'client';
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanName = String(name).trim();
  const cleanCompany = String(company || '').trim();
  const cleanProjectDescription = String(projectDescription || '').trim();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const now = new Date().toISOString();
  const hash = bcrypt.hashSync(String(password), 10);
  const verificationToken = crypto.randomBytes(16).toString('hex');
  const userInfo = db.prepare(`
    INSERT INTO users (email, password_hash, name, role, country, timezone, company, project_description, email_verified, email_verification_token, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
  `).run(cleanEmail, hash, cleanName, safeRole, country, timezone, cleanCompany, cleanProjectDescription, verificationToken, now);

  const userId = userInfo.lastInsertRowid;

  if (safeRole === 'client' && cleanProjectDescription) {
    db.prepare(`
      INSERT INTO leads (
        source, client_user_id, title, description, main_category, sub_category,
        skills, budget_min, budget_max, preferred_timezone, target_date,
        contact_name, contact_email, contact_phone, company_name,
        is_featured_post, free_for_matched, status, created_at
      ) VALUES ('project_post', ?, ?, ?, 'Consultants', 'Python', '[]', 80, 180, ?, '', ?, ?, '', ?, 0, 0, 'open', ?)
    `).run(
      userId,
      cleanCompany ? `${cleanCompany} — Fractional CTO Need` : `${cleanName} — Fractional CTO Need`,
      cleanProjectDescription,
      timezone,
      cleanName,
      cleanEmail,
      cleanCompany,
      now
    );
  }

  if (safeRole === 'consultant') {
    const parsedSkills = Array.isArray(skills)
      ? skills.map((s) => String(s).trim()).filter(Boolean)
      : String(skills || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
    const finalSkills = parsedSkills.length > 0 ? parsedSkills : ['Python', 'Architecture'];
    const safeCompletedProjects = Math.max(0, parseInt(completedProjects, 10) || 0);
    const cleanExperience = String(experience || '').trim();
    const baseSlug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'consultant';
    const slug = `${baseSlug}-${userId}`;
    const initials = cleanName
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'TC';
    const defaultSchedule = JSON.stringify({
      slotMinutes: 45,
      mon: { enabled: true, start: '09:00', end: '17:00' },
      tue: { enabled: true, start: '09:00', end: '17:00' },
      wed: { enabled: true, start: '09:00', end: '17:00' },
      thu: { enabled: true, start: '09:00', end: '17:00' },
      fri: { enabled: true, start: '09:00', end: '17:00' },
      sat: { enabled: false, start: '10:00', end: '14:00' },
      sun: { enabled: false, start: '10:00', end: '14:00' }
    });

    db.prepare(`
      INSERT INTO consultants (
        user_id, slug, headline, role_type, bio, experience, documentation_standards,
        main_category, sub_categories, sub_sub_categories, skills, languages_spoken,
        location_city, location_country, timezone, hourly_min, hourly_max, consultation_fee,
        github_url, linkedin_url, profile_verified, completed_projects, tier, plan_code,
        homepage_featured, subscription_status, account_status, registered_at, weekly_schedule, avatar_initials
      ) VALUES (?, ?, ?, 'Technical Consultant', ?, ?, '', 'Consultants', '["Python"]', '["FastAPI"]', ?, '["English"]', '', ?, ?, 80, 140, 60, '', '', 0, ?, 1, 'tier1_standard', 0, 'active', 'active', ?, ?, ?)
    `).run(
      userId,
      slug,
      cleanExperience ? `${cleanName} — ${cleanExperience.slice(0, 80)}` : `${cleanName} — Technical Consultant`,
      cleanExperience || 'Complete your onboarding profile with GitHub, LinkedIn, skills, and weekly hours.',
      cleanExperience,
      JSON.stringify(finalSkills),
      country,
      timezone,
      safeCompletedProjects,
      now,
      defaultSchedule,
      initials
    );
  }

  const branding = getEmailBranding();
  const verifyUrl = `${branding.baseUrl || 'http://localhost:3000'}/verify-email?token=${verificationToken}`;
  logEmail(cleanEmail, cleanName, 'welcome', { name: cleanName, email: cleanEmail, role: safeRole, company: cleanCompany });
  logEmail(
    cleanEmail,
    cleanName,
    safeRole === 'consultant' ? 'expert_email_verification' : 'owner_email_verification',
    {
      name: cleanName,
      email: cleanEmail,
      role: safeRole,
      verificationCode: verificationToken.slice(0, 8).toUpperCase(),
      verifyUrl
    }
  );
  sendAdminEmail(
    safeRole === 'consultant' ? 'admin_new_expert_reg' : 'admin_new_company_reg',
    { name: cleanName, email: cleanEmail, company: cleanCompany, role: safeRole }
  );
  createNotification(
    userId,
    'welcome',
    'Welcome to StackBridge',
    safeRole === 'client'
      ? 'Your Company Owner Workspace is ready. Post projects, match with experts, or book consultations.'
      : 'Your Technical Expert profile is registered.'
  );

  const row = db.prepare('SELECT id, email, name, role, country, timezone, company, project_description, created_at FROM users WHERE id = ?').get(userId);
  const user = {
    ...row,
    projectDescription: row.project_description || ''
  };
  if (safeRole === 'consultant') {
    const cRow = db.prepare('SELECT c.*, u.name, u.email FROM consultants c JOIN users u ON u.id = c.user_id WHERE c.user_id = ?').get(userId);
    user.consultant = formatConsultantRow(cRow);
  }
  const token = signToken(user);
  res.status(201).json({ token, user });
});

const failedLoginAttempts = new Map();

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const cleanEmail = String(email).trim().toLowerCase();
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
  if (!row || !bcrypt.compareSync(String(password), row.password_hash)) {
    const count = (failedLoginAttempts.get(cleanEmail) || 0) + 1;
    failedLoginAttempts.set(cleanEmail, count);
    if (count === 5) {
      sendAdminEmail('admin_suspicious_activity_alert', {
        email: cleanEmail,
        notes: `${count} consecutive failed login attempts detected.`
      });
    }
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  failedLoginAttempts.delete(cleanEmail);
  if (row.account_active === 0 || row.account_status === 'suspended' || row.account_status === 'deleted') {
    return res.status(403).json({ error: 'This account is suspended or deactivated. Please contact StackBridge support.' });
  }
  const ua = String(req.headers['user-agent'] || '').slice(0, 200);
  const prevUa = String(row.last_login_ua || '');
  if (ua) {
    db.prepare('UPDATE users SET last_login_ua = ? WHERE id = ?').run(ua, row.id);
  }
  const user = {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    adminRole: row.admin_role || 'super_admin',
    accountStatus: row.account_status || 'active',
    emailVerified: row.email_verified !== 0,
    country: row.country,
    timezone: row.timezone,
    company: row.company,
    projectDescription: row.project_description || '',
    created_at: row.created_at
  };
  if (user.role === 'consultant') {
    const cRow = db.prepare('SELECT c.*, u.name, u.email FROM consultants c JOIN users u ON u.id = c.user_id WHERE c.user_id = ?').get(user.id);
    user.consultant = formatConsultantRow(cRow);
  }
  logEmail(row.email, row.name, 'signin_congrats', {
    name: row.name,
    email: row.email,
    role: row.role,
    company: row.company,
    loginAt: new Date().toLocaleString()
  });
  if (prevUa && ua && prevUa !== ua) {
    logEmail(row.email, row.name, 'owner_new_login_alert', {
      name: row.name,
      email: row.email,
      role: row.role,
      loginAt: new Date().toLocaleString(),
      notes: `Device / Browser: ${ua.slice(0, 120)}`
    });
  }
  const token = signToken(user);
  res.json({ token, user });
});

app.post('/api/auth/verify-email', (req, res) => {
  const token = String(req.body?.token || req.query?.token || '').trim();
  if (!token) return res.status(400).json({ error: 'Verification token is required.' });
  const row = db.prepare('SELECT * FROM users WHERE email_verification_token = ?').get(token);
  if (!row) return res.status(404).json({ error: 'Invalid or already used verification token.' });
  db.prepare("UPDATE users SET email_verified = 1, email_verification_token = '' WHERE id = ?").run(row.id);
  logEmail(
    row.email,
    row.name,
    row.role === 'consultant' ? 'expert_profile_incomplete' : 'owner_email_verified',
    { name: row.name, email: row.email, role: row.role }
  );
  res.json({ ok: true, email: row.email });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
  if (!cleanEmail) return res.status(400).json({ error: 'Email address is required.' });
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
  if (row) {
    const resetCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    db.prepare('UPDATE users SET email_verification_token = ? WHERE id = ?').run(resetCode, row.id);
    logEmail(
      row.email,
      row.name,
      row.role === 'consultant' ? 'expert_password_reset' : 'owner_password_reset',
      { name: row.name, email: row.email, role: row.role, resetCode }
    );
  }
  res.json({ ok: true, message: 'If an account matches that email, a password reset code has been dispatched.' });
});

app.post('/api/auth/reset-password', (req, res) => {
  const { email, resetCode, newPassword } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !resetCode || !newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ error: 'Email, resetCode, and newPassword (min 6 chars) are required.' });
  }
  const row = db.prepare('SELECT * FROM users WHERE email = ? AND email_verification_token = ?').get(cleanEmail, String(resetCode).trim().toUpperCase());
  if (!row) return res.status(400).json({ error: 'Invalid email or reset code.' });
  const hash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare("UPDATE users SET password_hash = ?, email_verification_token = '' WHERE id = ?").run(hash, row.id);
  logEmail(
    row.email,
    row.name,
    row.role === 'consultant' ? 'expert_password_changed' : 'owner_password_changed',
    { name: row.name, email: row.email, role: row.role }
  );
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const user = { ...req.user };
  if (user.role === 'consultant') {
    const cRow = db.prepare('SELECT c.*, u.name, u.email FROM consultants c JOIN users u ON u.id = c.user_id WHERE c.user_id = ?').get(user.id);
    user.consultant = formatConsultantRow(cRow);
  }
  res.json({ user });
});

// --- Home Page Live Sections (On Boarded Projects + Tier 4 Exclusive Technical Expertise) ---
app.get('/api/home/overview', (_req, res) => {
  const projectRows = db.prepare(`
    SELECT id, title, description, sub_category, skills, budget_min, budget_max,
           project_type, preferred_timezone, company_name, status, is_featured_post, created_at
    FROM leads
    WHERE status NOT IN ('Draft', 'Cancelled')
    ORDER BY is_featured_post DESC, created_at DESC
    LIMIT 6
  `).all();

  const onBoardedProjects = projectRows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    subCategory: r.sub_category,
    skills: parseJson(r.skills, []),
    budgetMin: r.budget_min,
    budgetMax: r.budget_max,
    projectType: r.project_type || 'Hourly',
    preferredTimezone: r.preferred_timezone || 'America/New_York',
    companyName: r.company_name || 'Verified Company',
    status: r.status,
    isFeaturedPost: Boolean(r.is_featured_post),
    createdAt: r.created_at
  }));

  // Only Tier 4 (Exclusive Partner) members are visible on the home page
  const exclusiveRows = db.prepare(`
    SELECT c.*, u.name, u.email
    FROM consultants c
    JOIN users u ON u.id = c.user_id
    WHERE c.tier = 4
      AND c.account_status = 'active'
      AND (c.profile_visibility IS NULL OR c.profile_visibility != 'private')
    ORDER BY c.homepage_featured DESC, c.completed_projects DESC, c.avg_rating DESC
  `).all();

  const exclusiveExperts = exclusiveRows.map(formatConsultantRow);

  res.json({ onBoardedProjects, exclusiveExperts });
});

// --- Homepage Member Showcase (30 newest <= 30 days + $50/mo Featured) ---
app.get('/api/consultants/showcase', (_req, res) => {
  const rows = db.prepare(`
    SELECT c.*, u.name, u.email
    FROM consultants c
    JOIN users u ON u.id = c.user_id
    WHERE c.account_status = 'active'
    ORDER BY c.registered_at DESC
  `).all();

  const newMembers = [];
  const paidFeatured = [];

  for (const r of rows) {
    const formatted = formatConsultantRow(r);
    if (formatted.within30DayShowcase && newMembers.length < 30) {
      const regMs = new Date(r.registered_at).getTime();
      const daysSince = Math.max(1, Math.floor((Date.now() - regMs) / 86400000));
      newMembers.push({
        ...formatted,
        showcaseReason: 'new_member_30d',
        showcaseLabel: `New Member · Day ${daysSince}/30`
      });
    } else if (formatted.homepageFeatured) {
      paidFeatured.push({
        ...formatted,
        showcaseReason: 'paid_featured_50',
        showcaseLabel: 'Homepage Featured (+$50/mo)'
      });
    }
  }

  // Combine: paid featured members + up to 30 newest members within first month
  const combined = [...newMembers, ...paidFeatured].slice(0, 30);
  res.json({
    items: combined,
    newMembersCount: newMembers.length,
    paidFeaturedCount: paidFeatured.length
  });
});

// --- Directory Search & Filtering ---
app.get('/api/consultants', (req, res) => {
  const {
    q = '',
    mainCategory = '',
    subCategory = '',
    subSubCategory = '',
    roleType = '',
    skill = '',
    language = '',
    location = '',
    tier = '',
    premiumOnly = '',
    minBudget = '',
    maxBudget = '',
    minExperience = '',
    timezone = '',
    verifiedOnly = '',
    date = '',
    sort = 'priority'
  } = req.query;

  const rows = db.prepare(`
    SELECT c.*, u.name, u.email
    FROM consultants c
    JOIN users u ON u.id = c.user_id
    WHERE c.account_status = 'active' AND (c.profile_visibility IS NULL OR c.profile_visibility != 'private')
  `).all();

  const qLower = String(q).trim().toLowerCase();
  const skillLower = String(skill).trim().toLowerCase();
  const langLower = String(language).trim().toLowerCase();
  const locLower = String(location).trim().toLowerCase();
  const subLower = String(subCategory).trim().toLowerCase();
  const subSubLower = String(subSubCategory).trim().toLowerCase();
  const minB = minBudget ? Number(minBudget) : null;
  const maxB = maxBudget ? Number(maxBudget) : null;
  const minExp = minExperience ? Number(minExperience) : null;
  const tzLower = String(timezone).trim().toLowerCase();
  const tierNum = tier ? Number(tier) : null;

  let results = [];
  for (const row of rows) {
    const c = formatConsultantRow(row);

    if (mainCategory && c.mainCategory !== mainCategory) continue;
    if (roleType && c.roleType !== roleType) continue;
    if (subLower && !c.subCategories.some((s) => s.toLowerCase() === subLower)) continue;
    if (subSubLower && !c.subSubCategories.some((s) => s.toLowerCase() === subSubLower)) continue;
    if (skillLower && !c.skills.some((s) => s.toLowerCase().includes(skillLower))) continue;
    if (langLower && !c.languagesSpoken.some((l) => l.toLowerCase().includes(langLower))) continue;
    if (locLower) {
      const locBlob = `${c.locationCity} ${c.locationCountry} ${c.timezone}`.toLowerCase();
      if (!locBlob.includes(locLower)) continue;
    }
    if (tierNum && c.tier !== tierNum) continue;
    if (premiumOnly === 'true' && c.tier < 2) continue;
    if (verifiedOnly === 'true' && !c.profileVerified) continue;
    if (tzLower && !c.timezone.toLowerCase().includes(tzLower)) continue;
    if (minExp !== null && !Number.isNaN(minExp) && minExp > 0) {
      const yrMatch = `${c.experience} ${c.bio}`.match(/(\d+)\s*\+?\s*years?/i);
      const yrs = yrMatch ? Number(yrMatch[1]) : Math.max(1, Math.round((c.completedProjects || 0) / 2));
      if (yrs < minExp) continue;
    }
    if (minB !== null && !Number.isNaN(minB) && c.hourlyMax < minB) continue;
    if (maxB !== null && !Number.isNaN(maxB) && c.hourlyMin > maxB) continue;

    if (qLower) {
      const hay = [
        c.name,
        c.headline,
        c.roleType,
        c.bio,
        ...c.skills,
        ...c.subCategories,
        ...c.subSubCategories,
        c.locationCity,
        c.locationCountry
      ].join(' ').toLowerCase();
      if (!hay.includes(qLower)) continue;
    }

    let openSlotsOnDate = null;
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
      const slots = getAvailableSlotsForDate(row, String(date));
      if (slots.length === 0) continue; // Automatic Schedule Matching filter!
      openSlotsOnDate = slots;
    }

    results.push({
      ...c,
      openSlotsCountOnDate: openSlotsOnDate ? openSlotsOnDate.length : null,
      nextOpenSlotOnDate: openSlotsOnDate ? openSlotsOnDate[0] : null
    });
  }

  results.sort((a, b) => {
    if (sort === 'rating') return b.avgRating - a.avgRating || b.reviewCount - a.reviewCount;
    if (sort === 'rate_asc') return a.hourlyMin - b.hourlyMin;
    if (sort === 'rate_desc') return b.hourlyMax - a.hourlyMax;
    if (sort === 'projects') return b.completedProjects - a.completedProjects;
    if (sort === 'newest') return new Date(b.registeredAt) - new Date(a.registeredAt);
    // Default 'priority': Tier + Homepage Featured + Completed Projects + Rating
    const scoreA = a.tier * 100 + (a.homepageFeatured ? 50 : 0) + a.completedProjects;
    const scoreB = b.tier * 100 + (b.homepageFeatured ? 50 : 0) + b.completedProjects;
    return scoreB - scoreA || b.avgRating - a.avgRating;
  });

  res.json({ items: results, total: results.length });
});

// --- Consultant Detail ---
app.get('/api/consultants/:slug', (req, res) => {
  const row = db.prepare(`
    SELECT c.*, u.name, u.email
    FROM consultants c
    JOIN users u ON u.id = c.user_id
    WHERE c.slug = ?
  `).get(req.params.slug);

  if (!row) {
    return res.status(404).json({ error: 'Consultant not found.' });
  }

  const portfolios = db.prepare(`
    SELECT * FROM portfolios WHERE consultant_id = ? ORDER BY created_at DESC
  `).all(row.id).map((p) => ({
    ...p,
    techStack: parseJson(p.tech_stack, [])
  }));

  const reviews = db.prepare(`
    SELECT * FROM reviews WHERE consultant_id = ? ORDER BY created_at DESC
  `).all(row.id);

  // Build next 7 days availability preview
  const upcomingAvailability = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(Date.now() + i * 86400000).toISOString().slice(0, 10);
    const slots = getAvailableSlotsForDate(row, d);
    upcomingAvailability.push({ date: d, openSlots: slots });
  }

  res.json({
    consultant: formatConsultantRow(row),
    portfolios,
    reviews,
    upcomingAvailability
  });
});

app.get('/api/consultants/:id/slots', (req, res) => {
  const dateStr = String(req.query.date || new Date().toISOString().slice(0, 10));
  const row = db.prepare('SELECT * FROM consultants WHERE id = ?').get(Number(req.params.id));
  if (!row) return res.status(404).json({ error: 'Consultant not found' });
  const slots = getAvailableSlotsForDate(row, dateStr);
  res.json({ date: dateStr, timezone: row.timezone, slots });
});

// --- Consultant Onboarding & Profile Editing ---
app.put('/api/consultant/profile', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT * FROM consultants WHERE user_id = ?').get(req.user.id);
  if (!cRow) return res.status(404).json({ error: 'Consultant profile not found' });

  const body = req.body || {};
  const subCategories = Array.isArray(body.subCategories) ? body.subCategories : parseJson(cRow.sub_categories, []);
  const subSubCategories = Array.isArray(body.subSubCategories) ? body.sub_sub_categories === undefined ? body.subSubCategories : body.subSubCategories : parseJson(cRow.sub_sub_categories, []);
  const skills = Array.isArray(body.skills) ? body.skills : parseJson(cRow.skills, []);
  const languages = Array.isArray(body.languagesSpoken) ? body.languagesSpoken : parseJson(cRow.languages_spoken, ['English']);
  const weeklySchedule = body.weeklySchedule ? JSON.stringify(body.weeklySchedule) : cRow.weekly_schedule;

  const githubUrl = body.githubUrl !== undefined ? String(body.githubUrl).trim() : cRow.github_url;
  const linkedinUrl = body.linkedinUrl !== undefined ? String(body.linkedinUrl).trim() : cRow.linkedin_url;
  const verified = githubUrl && linkedinUrl ? 1 : 0;

  db.prepare(`
    UPDATE consultants
    SET headline = ?,
        role_type = ?,
        bio = ?,
        documentation_standards = ?,
        sub_categories = ?,
        sub_sub_categories = ?,
        skills = ?,
        languages_spoken = ?,
        location_city = ?,
        location_country = ?,
        timezone = ?,
        hourly_min = ?,
        hourly_max = ?,
        consultation_fee = ?,
        github_url = ?,
        linkedin_url = ?,
        profile_verified = ?,
        weekly_schedule = ?
    WHERE id = ?
  `).run(
    body.headline ?? cRow.headline,
    body.roleType ?? cRow.role_type,
    body.bio ?? cRow.bio,
    body.documentationStandards ?? cRow.documentation_standards,
    JSON.stringify(subCategories),
    JSON.stringify(subSubCategories),
    JSON.stringify(skills),
    JSON.stringify(languages),
    body.locationCity ?? cRow.location_city,
    body.locationCountry ?? cRow.location_country,
    body.timezone ?? cRow.timezone,
    Number(body.hourlyMin ?? cRow.hourly_min),
    Number(body.hourlyMax ?? cRow.hourly_max),
    Number(body.consultationFee ?? cRow.consultation_fee),
    githubUrl,
    linkedinUrl,
    verified,
    weeklySchedule,
    cRow.id
  );

  if (body.locationCountry) {
    db.prepare('UPDATE users SET country = ?, timezone = ? WHERE id = ?').run(
      body.locationCountry,
      body.timezone ?? req.user.timezone,
      req.user.id
    );
  }

  const updated = db.prepare(`
    SELECT c.*, u.name, u.email FROM consultants c JOIN users u ON u.id = c.user_id WHERE c.id = ?
  `).get(cRow.id);
  res.json({ consultant: formatConsultantRow(updated) });
});

app.post('/api/consultant/portfolios', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT id FROM consultants WHERE user_id = ?').get(req.user.id);
  const { title, clientType = '', techStack = [], summary, architectureOutcome = '', projectUrl = '' } = req.body || {};
  if (!title || !summary) {
    return res.status(400).json({ error: 'Title and summary are required.' });
  }
  const now = new Date().toISOString();
  const info = db.prepare(`
    INSERT INTO portfolios (consultant_id, title, client_type, tech_stack, summary, architecture_outcome, project_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(cRow.id, title, clientType, JSON.stringify(techStack), summary, architectureOutcome, projectUrl, now);
  res.status(201).json({ id: info.lastInsertRowid });
});

app.delete('/api/consultant/portfolios/:id', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT id FROM consultants WHERE user_id = ?').get(req.user.id);
  db.prepare('DELETE FROM portfolios WHERE id = ? AND consultant_id = ?').run(Number(req.params.id), cRow.id);
  res.json({ ok: true });
});

// Increment completed project count (tracks tier unlocks automatically)
app.post('/api/consultant/complete-project', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT * FROM consultants WHERE user_id = ?').get(req.user.id);
  const nextCount = (cRow.completed_projects || 0) + 1;
  db.prepare('UPDATE consultants SET completed_projects = ? WHERE id = ?').run(nextCount, cRow.id);
  const updated = db.prepare(`
    SELECT c.*, u.name, u.email FROM consultants c JOIN users u ON u.id = c.user_id WHERE c.id = ?
  `).get(cRow.id);
  res.json({
    consultant: formatConsultantRow(updated),
    unlockedMaxTier: getUnlockedMaxTier(nextCount)
  });
});

// --- Verified Reviews ---
app.post('/api/consultants/:id/reviews', requireAuth, requireRole('client', 'admin'), (req, res) => {
  const consultantId = Number(req.params.id);
  const {
    rating,
    comment,
    companyName = '',
    communicationRating = 5,
    technicalRating = 5,
    deliveryRating = 5
  } = req.body || {};
  const rNum = Number(rating);
  if (!rNum || rNum < 1 || rNum > 5 || !comment) {
    return res.status(400).json({ error: 'Valid rating (1-5) and comment are required.' });
  }
  const exists = db.prepare('SELECT id FROM consultants WHERE id = ?').get(consultantId);
  if (!exists) return res.status(404).json({ error: 'Consultant not found.' });

  const now = new Date().toISOString();
  const info = db.prepare(`
    INSERT INTO reviews (
      consultant_id, client_user_id, client_name, company_name, rating,
      communication_rating, technical_rating, delivery_rating, comment, verified, created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `).run(
    consultantId,
    req.user.id,
    req.user.name,
    companyName || req.user.company || 'Verified Client',
    rNum,
    Math.min(5, Math.max(1, Number(communicationRating) || rNum)),
    Math.min(5, Math.max(1, Number(technicalRating) || rNum)),
    Math.min(5, Math.max(1, Number(deliveryRating) || rNum)),
    comment,
    now
  );

  recalculateConsultantRating(consultantId);
  const cOwner = db.prepare('SELECT u.email, u.name FROM consultants c JOIN users u ON u.id = c.user_id WHERE c.id = ?').get(consultantId);
  if (cOwner) {
    logEmail(cOwner.email, cOwner.name, 'expert_review_received', {
      recipientName: cOwner.name,
      clientName: req.user.name,
      rating: rNum,
      notes: comment
    });
  }
  createNotification(
    req.user.id,
    'review',
    'Review submitted',
    `Your ${rNum}-star verified review has been published.`
  );
  const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ review });
});

// --- Consultation Booking & Fee Setup ---
app.post('/api/bookings', optionalAuth, (req, res) => {
  const {
    consultantId,
    bookingDate,
    startTime,
    clientName,
    clientEmail,
    topic = 'Technical Architecture & Stack Consultation',
    paymentId = null
  } = req.body || {};

  const cRow = db.prepare(`
    SELECT c.*, u.name AS consultant_name, u.email AS consultant_email
    FROM consultants c JOIN users u ON u.id = c.user_id
    WHERE c.id = ?
  `).get(Number(consultantId));

  if (!cRow) return res.status(404).json({ error: 'Consultant not found.' });
  if (!bookingDate || !startTime || !clientName || !clientEmail) {
    return res.status(400).json({ error: 'Consultant, date, time slot, name, and email are required.' });
  }

  const openSlots = getAvailableSlotsForDate(cRow, bookingDate);
  const matchedSlot = openSlots.find((s) => s.startTime === startTime);
  if (!matchedSlot) {
    return res.status(409).json({ error: 'Selected time slot is no longer available on this date.' });
  }

  if (cRow.consultation_fee > 0 && !paymentId) {
    return res.status(402).json({ error: 'Payment confirmation is required for paid consultation bookings.' });
  }

  const roomCode = crypto.randomBytes(3).toString('hex');
  const meetingLink = `https://meet.stackbridge.local/room/sb-${roomCode}`;
  const now = new Date().toISOString();

  const info = db.prepare(`
    INSERT INTO bookings (
      consultant_id, client_user_id, client_name, client_email, booking_date,
      start_time, end_time, timezone, topic, fee_amount, payment_id, meeting_link, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)
  `).run(
    cRow.id,
    req.user ? req.user.id : null,
    clientName,
    clientEmail,
    bookingDate,
    matchedSlot.startTime,
    matchedSlot.endTime,
    cRow.timezone,
    topic,
    cRow.consultation_fee,
    paymentId,
    meetingLink,
    now
  );

  // Send branded booking confirmation emails to BOTH client and consultant
  const mailPayload = {
    clientName,
    consultantName: cRow.consultant_name,
    bookingDate,
    startTime: matchedSlot.startTime,
    endTime: matchedSlot.endTime,
    timezone: cRow.timezone,
    topic,
    feeAmount: cRow.consultation_fee,
    meetingLink
  };
  logEmail(clientEmail, clientName, 'owner_booking_requested', { ...mailPayload, recipientName: clientName });
  logEmail(clientEmail, clientName, 'booking_confirmation', { ...mailPayload, recipientName: clientName });
  logEmail(cRow.consultant_email, cRow.consultant_name, 'expert_new_consultation_request', { ...mailPayload, recipientName: cRow.consultant_name });
  logEmail(cRow.consultant_email, cRow.consultant_name, 'booking_confirmation', { ...mailPayload, role: 'consultant', recipientName: cRow.consultant_name });
  if (req.user?.id) {
    createNotification(
      req.user.id,
      'booking',
      'Booking confirmed',
      `Consultation with ${cRow.consultant_name} on ${bookingDate} (${matchedSlot.startTime}) is confirmed.`
    );
  }

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ booking });
});

app.get('/api/bookings', requireAuth, (req, res) => {
  let rows = [];
  if (req.user.role === 'admin') {
    rows = db.prepare(`
      SELECT b.*, u.name AS consultant_name, c.slug AS consultant_slug, c.tier AS consultant_tier
      FROM bookings b
      JOIN consultants c ON c.id = b.consultant_id
      JOIN users u ON u.id = c.user_id
      ORDER BY b.booking_date DESC, b.start_time DESC
    `).all();
  } else if (req.user.role === 'consultant' && req.user.consultant) {
    rows = db.prepare(`
      SELECT b.*, u.name AS consultant_name, c.slug AS consultant_slug, c.tier AS consultant_tier
      FROM bookings b
      JOIN consultants c ON c.id = b.consultant_id
      JOIN users u ON u.id = c.user_id
      WHERE b.consultant_id = ?
      ORDER BY b.booking_date DESC, b.start_time DESC
    `).all(req.user.consultant.id);
  } else {
    rows = db.prepare(`
      SELECT b.*, u.name AS consultant_name, c.slug AS consultant_slug, c.tier AS consultant_tier
      FROM bookings b
      JOIN consultants c ON c.id = b.consultant_id
      JOIN users u ON u.id = c.user_id
      WHERE b.client_user_id = ? OR b.client_email = ?
      ORDER BY b.booking_date DESC, b.start_time DESC
    `).all(req.user.id, req.user.email);
  }

  const totalRevenue = rows.filter((b) => b.status !== 'cancelled').reduce((sum, b) => sum + (b.fee_amount || 0), 0);
  const confirmedCount = rows.filter((b) => b.status === 'confirmed').length;
  const completedCount = rows.filter((b) => b.status === 'completed').length;

  res.json({
    items: rows,
    summary: {
      totalBookings: rows.length,
      confirmedCount,
      completedCount,
      totalRevenue
    }
  });
});

app.patch('/api/bookings/:id/status', requireAuth, (req, res) => {
  const { status, reason = '' } = req.body || {};
  if (!['confirmed', 'completed', 'cancelled', 'rejected', 'disputed'].includes(status)) {
    return res.status(400).json({ error: 'Invalid booking status.' });
  }
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(Number(req.params.id));
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });

  const isConsultantOwner = req.user.consultant && req.user.consultant.id === booking.consultant_id;
  if (req.user.role !== 'admin' && !isConsultantOwner) {
    return res.status(403).json({ error: 'Not authorized to update this booking.' });
  }

  const prevStatus = booking.status;
  db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(status, booking.id);

  const cInfo = db.prepare(`
    SELECT c.id, c.completed_projects, c.tier, u.email AS consultant_email, u.name AS consultant_name
    FROM consultants c JOIN users u ON u.id = c.user_id WHERE c.id = ?
  `).get(booking.consultant_id);

  const mailCtx = {
    clientName: booking.client_name,
    consultantName: cInfo?.consultant_name || 'Consultant',
    bookingDate: booking.booking_date,
    startTime: booking.start_time,
    endTime: booking.end_time,
    timezone: booking.timezone,
    meetingLink: booking.meeting_link,
    bookingId: booking.id,
    reason
  };

  if (status === 'confirmed' && prevStatus !== 'confirmed') {
    logEmail(booking.client_email, booking.client_name, 'owner_booking_confirmed', { ...mailCtx, recipientName: booking.client_name });
    if (cInfo) logEmail(cInfo.consultant_email, cInfo.consultant_name, 'expert_booking_confirmed', { ...mailCtx, recipientName: cInfo.consultant_name });
  } else if (status === 'rejected') {
    logEmail(booking.client_email, booking.client_name, 'owner_booking_rejected', { ...mailCtx, recipientName: booking.client_name });
  } else if (status === 'cancelled') {
    logEmail(booking.client_email, booking.client_name, 'owner_booking_cancelled', { ...mailCtx, recipientName: booking.client_name });
    if (cInfo) logEmail(cInfo.consultant_email, cInfo.consultant_name, 'expert_booking_cancelled', { ...mailCtx, recipientName: cInfo.consultant_name });
  } else if (status === 'disputed') {
    sendAdminEmail('admin_booking_dispute', { ...mailCtx, notes: reason || 'Booking flagged as disputed.' });
  }

  // Auto-increment completed_projects when transitioning to completed!
  if (status === 'completed' && prevStatus !== 'completed') {
    const prevTierMax = getUnlockedMaxTier(cInfo?.completed_projects || 0);
    db.prepare('UPDATE consultants SET completed_projects = completed_projects + 1 WHERE id = ?').run(booking.consultant_id);
    const updatedCount = (cInfo?.completed_projects || 0) + 1;
    const nextTierMax = getUnlockedMaxTier(updatedCount);
    logEmail(booking.client_email, booking.client_name, 'owner_consultation_completed', { ...mailCtx, recipientName: booking.client_name });
    logEmail(booking.client_email, booking.client_name, 'owner_submit_review', { ...mailCtx, recipientName: booking.client_name });
    if (cInfo) {
      logEmail(cInfo.consultant_email, cInfo.consultant_name, 'expert_project_completed', {
        recipientName: cInfo.consultant_name,
        projectTitle: booking.topic || 'Consultation Session',
        completedProjects: updatedCount
      });
      if (nextTierMax > prevTierMax) {
        logEmail(cInfo.consultant_email, cInfo.consultant_name, 'expert_tier_eligibility_reached', {
          recipientName: cInfo.consultant_name,
          unlockedTier: nextTierMax,
          completedProjects: updatedCount
        });
      }
    }
  }

  res.json({ ok: true, status });
});

// --- Client Project Posts, Get Matched & Lead Unlocking ---
app.get('/api/leads', optionalAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM leads ORDER BY is_featured_post DESC, created_at DESC').all();
  const viewerConsultant = req.user?.consultant || null;
  const viewerTier = viewerConsultant ? viewerConsultant.tier : 1;
  const tierMeta = TIERS[viewerTier] || TIERS[1];

  const items = rows.map((lead) => {
    let unlocked = false;
    let matchSource = null;

    if (req.user?.role === 'admin' || (req.user && lead.client_user_id === req.user.id)) {
      unlocked = true;
    } else if (viewerConsultant) {
      const m = db.prepare('SELECT * FROM lead_matches WHERE lead_id = ? AND consultant_id = ?').get(lead.id, viewerConsultant.id);
      if (m && m.unlocked) {
        unlocked = true;
        matchSource = m.match_source;
      } else if (viewerTier === 4) {
        // Tier 4 gets unlimited free leads, still allow 1-click reveal or auto-reveal
        unlocked = false;
      }
    }

    const unlockCostUsd = lead.free_for_matched ? 0 : tierMeta.leadUnlockFeeUsd;

    return {
      id: lead.id,
      source: lead.source,
      title: lead.title,
      description: lead.description,
      mainCategory: lead.main_category,
      subCategory: lead.sub_category,
      skills: parseJson(lead.skills, []),
      budgetMin: lead.budget_min,
      budgetMax: lead.budget_max,
      preferredTimezone: lead.preferred_timezone,
      targetDate: lead.target_date,
      isFeaturedPost: Boolean(lead.is_featured_post),
      freeForMatched: Boolean(lead.free_for_matched),
      status: lead.status,
      createdAt: lead.created_at,
      unlocked,
      matchSource,
      unlockCostUsd,
      // Contact details hidden unless unlocked by membership plan or owner/admin
      contactName: unlocked ? lead.contact_name : `${lead.contact_name.slice(0, 1)}*** (Unlock to view)`,
      contactEmail: unlocked ? lead.contact_email : 'hidden@client-lead.locked',
      contactPhone: unlocked ? lead.contact_phone : '***-***-****',
      companyName: unlocked ? lead.company_name : 'Verified Client (Masked)'
    };
  });

  res.json({ items });
});

app.post('/api/leads', optionalAuth, (req, res) => {
  const {
    source = 'project_post',
    title,
    description,
    subCategory = 'Python',
    skills = [],
    budgetMin = 60,
    budgetMax = 150,
    preferredTimezone = 'America/New_York',
    targetDate = '',
    contactName,
    contactEmail,
    contactPhone = '',
    companyName = '',
    isFeaturedPost = false,
    paymentId = null
  } = req.body || {};

  if (!title || !description || !contactName || !contactEmail) {
    return res.status(400).json({ error: 'Title, description, contact name, and email are required.' });
  }
  if (isFeaturedPost && !paymentId) {
    return res.status(402).json({ error: 'Payment confirmation required for Featured Project Posts.' });
  }

  const isGetMatched = source === 'get_matched';
  const now = new Date().toISOString();
  const info = db.prepare(`
    INSERT INTO leads (
      source, client_user_id, title, description, main_category, sub_category,
      skills, budget_min, budget_max, preferred_timezone, target_date,
      contact_name, contact_email, contact_phone, company_name,
      is_featured_post, free_for_matched, status, created_at
    ) VALUES (?, ?, ?, ?, 'Consultants', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    isGetMatched ? 'get_matched' : 'project_post',
    req.user ? req.user.id : null,
    title,
    description,
    subCategory,
    JSON.stringify(skills),
    Number(budgetMin) || 60,
    Number(budgetMax) || 150,
    preferredTimezone,
    targetDate,
    contactName,
    contactEmail,
    contactPhone,
    companyName,
    isFeaturedPost ? 1 : 0,
    isGetMatched ? 1 : 0,
    isGetMatched ? 'matched' : 'open',
    now
  );

  const leadId = info.lastInsertRowid;
  let matchedConsultants = [];

  // Get Matched submissions are delivered directly as free leads to top matching consultants!
  if (isGetMatched) {
    const allConsultants = db.prepare(`
      SELECT c.*, u.name, u.email
      FROM consultants c JOIN users u ON u.id = c.user_id
      WHERE c.account_status = 'active'
      ORDER BY c.tier DESC, c.completed_projects DESC
    `).all();

    const targetSkills = new Set(skills.map((s) => String(s).toLowerCase()));
    const ranked = allConsultants
      .map((c) => {
        const cSkills = parseJson(c.skills, []).map((s) => s.toLowerCase());
        const cSubs = parseJson(c.sub_categories, []).map((s) => s.toLowerCase());
        let score = c.tier * 10 + (c.homepage_featured ? 5 : 0);
        if (cSubs.includes(String(subCategory).toLowerCase())) score += 25;
        for (const sk of targetSkills) {
          if (cSkills.some((cs) => cs.includes(sk))) score += 15;
        }
        return { c, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    for (const item of ranked) {
      db.prepare(`
        INSERT OR IGNORE INTO lead_matches (lead_id, consultant_id, match_source, unlocked, fee_paid, created_at)
        VALUES (?, ?, 'get_matched', 1, 0, ?)
      `).run(leadId, item.c.id, now);
      logEmail(item.c.email, item.c.name, 'lead_matched', {
        consultantName: item.c.name,
        recipientName: item.c.name,
        leadTitle: title,
        sourceLabel: 'Get Matched Tool',
        skills,
        budgetMin,
        budgetMax,
        isFree: true
      });
      matchedConsultants.push({ id: item.c.id, name: item.c.name, slug: item.c.slug });
    }
    logEmail(contactEmail, contactName, 'owner_get_matched_received', {
      recipientName: contactName,
      projectTitle: title,
      matchCount: matchedConsultants.length
    });
    if (matchedConsultants.length > 0) {
      logEmail(contactEmail, contactName, 'owner_consultant_match', {
        recipientName: contactName,
        projectTitle: title,
        notes: `Matched Experts: ${matchedConsultants.map((m) => m.name).join(', ')}`
      });
    }
  } else {
    logEmail(contactEmail, contactName, 'owner_project_created', {
      recipientName: contactName,
      projectTitle: title
    });
    logEmail(contactEmail, contactName, 'owner_project_published', {
      recipientName: contactName,
      projectTitle: title
    });
    const topExperts = db.prepare(`
      SELECT c.*, u.name, u.email FROM consultants c JOIN users u ON u.id = c.user_id
      WHERE c.account_status = 'active' ORDER BY c.tier DESC LIMIT 3
    `).all();
    for (const ex of topExperts) {
      logEmail(ex.email, ex.name, 'expert_new_lead_available', {
        recipientName: ex.name,
        leadTitle: title,
        budgetMin,
        budgetMax
      });
    }
  }

  res.status(201).json({ leadId: Number(leadId), matchedConsultants });
});

app.post('/api/leads/:id/unlock', requireAuth, requireRole('consultant'), (req, res) => {
  const leadId = Number(req.params.id);
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(leadId);
  if (!lead) return res.status(404).json({ error: 'Lead not found.' });

  const cRow = db.prepare('SELECT * FROM consultants WHERE user_id = ?').get(req.user.id);
  const tierMeta = TIERS[cRow.tier] || TIERS[1];
  const requiredFee = lead.free_for_matched ? 0 : tierMeta.leadUnlockFeeUsd;

  if (requiredFee > 0 && !req.body?.paymentId) {
    return res.status(402).json({
      error: `Unlocking this lead on Tier ${cRow.tier} (${tierMeta.name}) requires a $${requiredFee} payment.`,
      requiredFeeUsd: requiredFee
    });
  }

  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO lead_matches (lead_id, consultant_id, match_source, unlocked, fee_paid, lead_status, created_at)
    VALUES (?, ?, 'unlocked', 1, ?, 'Purchased', ?)
    ON CONFLICT(lead_id, consultant_id) DO UPDATE SET unlocked = 1, fee_paid = excluded.fee_paid, lead_status = 'Purchased'
  `).run(leadId, cRow.id, requiredFee, now);

  logEmail(req.user.email, req.user.name, 'expert_lead_details_unlocked', {
    recipientName: req.user.name,
    leadTitle: lead.title,
    clientName: lead.contact_name
  });
  if (requiredFee > 0) {
    logEmail(req.user.email, req.user.name, 'expert_lead_purchase_success', {
      recipientName: req.user.name,
      leadTitle: lead.title,
      currency: 'USD',
      amount: requiredFee
    });
    logEmail(req.user.email, req.user.name, 'expert_lead_purchase_receipt', {
      recipientName: req.user.name,
      leadTitle: lead.title,
      currency: 'USD',
      amount: requiredFee,
      gatewayPaymentId: req.body?.paymentId
    });
  }
  if (lead.contact_email) {
    logEmail(lead.contact_email, lead.contact_name, 'owner_consultant_interested', {
      recipientName: lead.contact_name,
      consultantName: req.user.name,
      projectTitle: lead.title
    });
  }

  res.json({
    ok: true,
    lead: {
      id: lead.id,
      contactName: lead.contact_name,
      contactEmail: lead.contact_email,
      contactPhone: lead.contact_phone,
      companyName: lead.company_name
    }
  });
});

// --- Direct Messaging System (Blocked for Free Tier 1 consultants) ---
app.get('/api/messages', requireAuth, (req, res) => {
  const consultantIdParam = req.query.consultantId ? Number(req.query.consultantId) : null;
  let rows = [];

  if (req.user.role === 'consultant' && req.user.consultant) {
    rows = db.prepare(`
      SELECT m.*, su.name AS sender_name, su.role AS sender_role, ru.name AS recipient_name, cu.name AS consultant_name, c.tier AS consultant_tier
      FROM messages m
      JOIN users su ON su.id = m.sender_user_id
      JOIN users ru ON ru.id = m.recipient_user_id
      JOIN consultants c ON c.id = m.consultant_id
      JOIN users cu ON cu.id = c.user_id
      WHERE m.consultant_id = ?
      ORDER BY m.created_at ASC
    `).all(req.user.consultant.id);
  } else if (consultantIdParam) {
    rows = db.prepare(`
      SELECT m.*, su.name AS sender_name, su.role AS sender_role, ru.name AS recipient_name, cu.name AS consultant_name, c.tier AS consultant_tier
      FROM messages m
      JOIN users su ON su.id = m.sender_user_id
      JOIN users ru ON ru.id = m.recipient_user_id
      JOIN consultants c ON c.id = m.consultant_id
      JOIN users cu ON cu.id = c.user_id
      WHERE m.consultant_id = ? AND (m.sender_user_id = ? OR m.recipient_user_id = ?)
      ORDER BY m.created_at ASC
    `).all(consultantIdParam, req.user.id, req.user.id);
  } else {
    rows = db.prepare(`
      SELECT m.*, su.name AS sender_name, su.role AS sender_role, ru.name AS recipient_name, cu.name AS consultant_name, c.tier AS consultant_tier
      FROM messages m
      JOIN users su ON su.id = m.sender_user_id
      JOIN users ru ON ru.id = m.recipient_user_id
      JOIN consultants c ON c.id = m.consultant_id
      JOIN users cu ON cu.id = c.user_id
      WHERE m.sender_user_id = ? OR m.recipient_user_id = ?
      ORDER BY m.created_at ASC
    `).all(req.user.id, req.user.id);
  }

  res.json({ items: rows });
});

app.post('/api/messages', requireAuth, (req, res) => {
  if (req.user.messagingSuspended) {
    return res.status(403).json({ error: 'Messaging access has been suspended by moderation.' });
  }
  const { consultantId, recipientUserId, body, attachmentName = '', attachmentUrl = '' } = req.body || {};
  if (!body || !String(body).trim()) {
    return res.status(400).json({ error: 'Message text is required.' });
  }

  let targetConsultant = null;
  let targetRecipientId = null;

  if (req.user.role === 'consultant') {
    targetConsultant = db.prepare('SELECT * FROM consultants WHERE user_id = ?').get(req.user.id);
    if (!targetConsultant || targetConsultant.tier < 2) {
      return res.status(403).json({
        error: 'Direct messaging is disabled on Tier 1 (Standard Free Plan). Upgrade to Verified Consultant (Tier 2) or higher to message clients.'
      });
    }
    if (!recipientUserId) {
      return res.status(400).json({ error: 'recipientUserId is required.' });
    }
    targetRecipientId = Number(recipientUserId);
  } else {
    targetConsultant = db.prepare('SELECT * FROM consultants WHERE id = ?').get(Number(consultantId));
    if (!targetConsultant) {
      return res.status(404).json({ error: 'Consultant not found.' });
    }
    if (targetConsultant.tier < 2) {
      return res.status(403).json({
        error: 'Direct messaging is only available for Premium / Paid Tier consultants (Tier 2+). Free members cannot use direct chat.'
      });
    }
    targetRecipientId = targetConsultant.user_id;
  }

  const clientUid = req.user.role === 'consultant' ? targetRecipientId : req.user.id;
  const threadId = `c${targetConsultant.id}_u${clientUid}`;
  const now = new Date().toISOString();

  const info = db.prepare(`
    INSERT INTO messages (thread_id, sender_user_id, recipient_user_id, consultant_id, body, attachment_name, attachment_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(threadId, req.user.id, targetRecipientId, targetConsultant.id, String(body).trim(), String(attachmentName || ''), String(attachmentUrl || ''), now);

  const message = db.prepare(`
    SELECT m.*, su.name AS sender_name, su.role AS sender_role
    FROM messages m JOIN users su ON su.id = m.sender_user_id
    WHERE m.id = ?
  `).get(info.lastInsertRowid);

  createNotification(
    targetRecipientId,
    'message',
    'New message received',
    `${req.user.name}: ${String(body).trim().slice(0, 80)}`
  );
  const recipientRow = db.prepare('SELECT email, name FROM users WHERE id = ?').get(targetRecipientId);
  if (recipientRow) {
    logEmail(recipientRow.email, recipientRow.name, 'expert_new_message', {
      recipientName: recipientRow.name,
      senderName: req.user.name,
      notes: String(body).trim().slice(0, 220)
    });
  }

  res.status(201).json({ message });
});

app.post('/api/messages/:id/report', requireAuth, (req, res) => {
  const msgId = Number(req.params.id);
  const reason = String(req.body?.reason || 'Abusive or policy-violating message').trim();
  db.prepare(`
    INSERT INTO message_reports (message_id, reporter_user_id, reason, status, created_at)
    VALUES (?, ?, ?, 'open', ?)
  `).run(msgId, req.user.id, reason, new Date().toISOString());
  sendAdminEmail('admin_new_report_complaint', {
    email: req.user.email,
    notes: `Message #${msgId} reported: ${reason}`
  });
  res.status(201).json({ ok: true });
});

// --- Online Payments: Stripe (Outside India) & Razorpay (India) ---
app.post('/api/checkout/session', optionalAuth, (req, res) => {
  const {
    country = 'US',
    purpose,
    amountUsd,
    metadata = {}
  } = req.body || {};

  const upperCountry = String(country || 'US').trim().toUpperCase();
  const isIndia = upperCountry === 'IN' || upperCountry === 'INDIA';
  const usd = Number(amountUsd);
  if (Number.isNaN(usd) || usd < 0) {
    return res.status(400).json({ error: 'Valid amountUsd is required.' });
  }

  const gateway = isIndia ? 'razorpay' : 'stripe';
  const currency = isIndia ? 'INR' : 'USD';
  const displayAmount = isIndia ? Math.round(usd * USD_TO_INR_RATE) : usd;

  res.json({
    sessionId: `chk_${crypto.randomBytes(6).toString('hex')}`,
    gateway,
    country: isIndia ? 'IN' : upperCountry,
    currency,
    amountUsd: usd,
    displayAmount,
    purpose,
    metadata,
    publicKey: isIndia
      ? (process.env.RAZORPAY_KEY_ID || 'rzp_test_StackBridge2026')
      : (process.env.STRIPE_PUBLISHABLE_KEY || 'pk_test_StackBridge2026'),
    testModeNotice: isIndia
      ? 'Razorpay Test Gateway active for India (IN) billing.'
      : 'Stripe Test Gateway active for international (non-India) billing.'
  });
});

app.post('/api/checkout/verify', optionalAuth, (req, res) => {
  const {
    country = 'US',
    purpose,
    amountUsd,
    referenceId = '',
    metadata = {},
    testToken = 'tok_test_verified'
  } = req.body || {};

  const upperCountry = String(country || 'US').trim().toUpperCase();
  const isIndia = upperCountry === 'IN' || upperCountry === 'INDIA';
  const gateway = isIndia ? 'razorpay' : 'stripe';
  const currency = isIndia ? 'INR' : 'USD';
  const usd = Number(amountUsd) || 0;
  const chargedAmount = isIndia ? Math.round(usd * USD_TO_INR_RATE) : usd;
  const gatewayPaymentId = isIndia
    ? `pay_rzp_test_${crypto.randomBytes(5).toString('hex')}`
    : `pi_stripe_test_${crypto.randomBytes(5).toString('hex')}`;
  const now = new Date().toISOString();

  const paymentInfo = db.prepare(`
    INSERT INTO payments (user_id, gateway, country, currency, amount, purpose, reference_id, gateway_payment_id, status, metadata, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'succeeded', ?, ?)
  `).run(
    req.user ? req.user.id : null,
    gateway,
    isIndia ? 'IN' : upperCountry,
    currency,
    chargedAmount,
    purpose,
    String(referenceId || ''),
    gatewayPaymentId,
    JSON.stringify({ ...metadata, amountUsd: usd, testToken }),
    now
  );

  const paymentId = Number(paymentInfo.lastInsertRowid);
  let effectResult = null;

  // Execute business action for membership upgrades or homepage featured add-on
  if (purpose === 'membership_upgrade' && req.user?.role === 'consultant') {
    const plan = getPlanByCode(metadata.planCode);
    const cRow = db.prepare('SELECT * FROM consultants WHERE user_id = ?').get(req.user.id);
    const unlockedMax = getUnlockedMaxTier(cRow.completed_projects || 0);
    // Allow tier upgrade if unlocked by completed projects OR explicit admin/override demo, enforce rule clearly
    if (plan.tier > unlockedMax && !metadata.allowFastTrackPreview) {
      return res.status(400).json({
        error: `Tier ${plan.tier} requires ${TIERS[plan.tier].minCompletedProjects}+ completed projects (you have ${cRow.completed_projects}).`
      });
    }

    const expiresAt = plan.monthlyPriceUsd > 0
      ? new Date(Date.now() + 30 * 86400 * 1000).toISOString()
      : null;

    db.prepare(`
      UPDATE consultants
      SET tier = ?,
          plan_code = ?,
          homepage_featured = ?,
          subscription_status = 'active',
          account_status = 'active',
          subscription_expires_at = ?,
          last_renewal_reminder_at = NULL
      WHERE id = ?
    `).run(plan.tier, plan.code, plan.homepageFeatured ? 1 : 0, expiresAt, cRow.id);

    const tierMeta = TIERS[plan.tier];
    const isRenewal = cRow.plan_code === plan.code;
    logEmail(req.user.email, req.user.name, 'membership_updated', {
      name: req.user.name,
      planName: plan.name,
      tier: plan.tier,
      tierName: tierMeta.name,
      homepageFeatured: plan.homepageFeatured,
      leadFee: tierMeta.leadUnlockFeeUsd,
      directChatEnabled: tierMeta.directChatEnabled,
      expiresAt
    });
    logEmail(req.user.email, req.user.name, isRenewal ? 'expert_membership_renewed' : 'expert_membership_upgraded', {
      recipientName: req.user.name,
      planName: plan.name,
      tier: plan.tier,
      currency,
      amount: chargedAmount
    });
    logEmail(req.user.email, req.user.name, 'expert_membership_payment_receipt', {
      recipientName: req.user.name,
      planName: plan.name,
      currency,
      amount: chargedAmount,
      gatewayPaymentId
    });
    effectResult = { planCode: plan.code, tier: plan.tier, homepageFeatured: plan.homepageFeatured };
  } else if (purpose === 'homepage_featured' && req.user?.role === 'consultant') {
    const cRow = db.prepare('SELECT * FROM consultants WHERE user_id = ?').get(req.user.id);
    const featuredCode = `tier${cRow.tier}_featured`;
    const expiresAt = cRow.subscription_expires_at || new Date(Date.now() + 30 * 86400 * 1000).toISOString();
    db.prepare(`
      UPDATE consultants
      SET homepage_featured = 1,
          plan_code = ?,
          subscription_status = 'active',
          subscription_expires_at = ?
      WHERE id = ?
    `).run(featuredCode, expiresAt, cRow.id);
    logEmail(req.user.email, req.user.name, 'expert_featured_activated', {
      recipientName: req.user.name,
      currency,
      amount: chargedAmount,
      gatewayPaymentId
    });
    effectResult = { homepageFeatured: true, planCode: featuredCode };
  }

  if (req.user?.email) {
    if (purpose === 'project_post' || purpose === 'featured_project_post') {
      logEmail(req.user.email, req.user.name, 'owner_project_payment_success', {
        recipientName: req.user.name,
        currency,
        amount: chargedAmount,
        gatewayPaymentId
      });
    } else if (purpose === 'consultation_booking') {
      logEmail(req.user.email, req.user.name, 'owner_consultation_payment_success', {
        recipientName: req.user.name,
        currency,
        amount: chargedAmount,
        gatewayPaymentId
      });
    }
    logEmail(req.user.email, req.user.name, 'owner_payment_receipt', {
      recipientName: req.user.name,
      currency,
      amount: chargedAmount,
      gatewayPaymentId,
      notes: `Purpose: ${purpose}`
    });
  }

  if (req.user?.id) {
    createNotification(
      req.user.id,
      'payment',
      'Payment successful',
      `Payment ${gatewayPaymentId} (${currency} ${chargedAmount}) succeeded via ${gateway === 'razorpay' ? 'Razorpay' : 'Stripe'}.`
    );
  }

  res.status(201).json({
    payment: {
      id: paymentId,
      gateway,
      currency,
      chargedAmount,
      amountUsd: usd,
      gatewayPaymentId,
      status: 'succeeded'
    },
    effectResult
  });
});

app.post('/api/checkout/fail', optionalAuth, (req, res) => {
  const { country = 'US', purpose = 'payment', amountUsd = 0, reason = 'Gateway declined transaction' } = req.body || {};
  const upperCountry = String(country || 'US').trim().toUpperCase();
  const isIndia = upperCountry === 'IN' || upperCountry === 'INDIA';
  const gateway = isIndia ? 'razorpay' : 'stripe';
  const currency = isIndia ? 'INR' : 'USD';
  const chargedAmount = isIndia ? Math.round(Number(amountUsd || 0) * USD_TO_INR_RATE) : Number(amountUsd || 0);
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO payments (user_id, gateway, country, currency, amount, purpose, reference_id, gateway_payment_id, status, metadata, created_at)
    VALUES (?, ?, ?, ?, ?, ?, '', ?, 'failed', ?, ?)
  `).run(req.user?.id || null, gateway, isIndia ? 'IN' : upperCountry, currency, chargedAmount, purpose, `fail_${crypto.randomBytes(4).toString('hex')}`, JSON.stringify({ reason }), now);

  if (req.user?.email) {
    const templateKey = purpose.includes('lead')
      ? 'expert_lead_purchase_failed'
      : req.user.role === 'consultant'
        ? 'expert_payment_failed'
        : 'owner_project_payment_failed';
    logEmail(req.user.email, req.user.name, templateKey, {
      recipientName: req.user.name,
      currency,
      amount: chargedAmount,
      gateway,
      reason
    });
  }
  sendAdminEmail('admin_payment_failure_alert', {
    email: req.user?.email || 'guest',
    gateway,
    currency,
    amount: chargedAmount,
    reason: `${purpose}: ${reason}`
  });
  res.json({ ok: true, status: 'failed' });
});

// --- 3 Banner Advertisement Spaces ---
app.get('/api/banners', (_req, res) => {
  const rows = db.prepare('SELECT * FROM banners WHERE active = 1').all();
  // Increment lightweight impressions
  db.prepare('UPDATE banners SET impressions = impressions + 1 WHERE active = 1').run();
  res.json({ items: rows });
});

app.post('/api/banners/:slotKey/click', (req, res) => {
  db.prepare('UPDATE banners SET clicks = clicks + 1 WHERE slot_key = ?').run(req.params.slotKey);
  res.json({ ok: true });
});

app.put('/api/admin/banners/:slotKey', requireAuth, requireRole('admin'), (req, res) => {
  const { title, subtitle, cta_text, cta_url, sponsor_name, badge_label, active = 1 } = req.body || {};
  db.prepare(`
    UPDATE banners
    SET title = ?, subtitle = ?, cta_text = ?, cta_url = ?, sponsor_name = ?, badge_label = ?, active = ?
    WHERE slot_key = ?
  `).run(title, subtitle, cta_text, cta_url, sponsor_name, badge_label, active ? 1 : 0, req.params.slotKey);
  res.json({ ok: true });
});

// --- Case Studies & Open Comments ---
app.get('/api/case-studies', (_req, res) => {
  const rows = db.prepare(`
    SELECT cs.*, (SELECT COUNT(*) FROM case_study_comments c WHERE c.case_study_id = cs.id) AS comment_count
    FROM case_studies cs ORDER BY cs.published_at DESC
  `).all().map((r) => ({ ...r, metrics: parseJson(r.metrics, []) }));
  res.json({ items: rows });
});

app.get('/api/case-studies/:slug', (req, res) => {
  const cs = db.prepare('SELECT * FROM case_studies WHERE slug = ?').get(req.params.slug);
  if (!cs) return res.status(404).json({ error: 'Case study not found.' });
  const comments = db.prepare(`
    SELECT * FROM case_study_comments WHERE case_study_id = ? ORDER BY created_at ASC
  `).all(cs.id);
  res.json({
    caseStudy: { ...cs, metrics: parseJson(cs.metrics, []) },
    comments
  });
});

app.post('/api/case-studies', requireAuth, requireRole('admin'), (req, res) => {
  const { title, category, summary, content, metrics = [] } = req.body || {};
  if (!title || !summary || !content) {
    return res.status(400).json({ error: 'Title, summary, and content are required.' });
  }
  const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString().slice(-4)}`;
  const now = new Date().toISOString();
  const info = db.prepare(`
    INSERT INTO case_studies (slug, title, category, summary, content, author_name, metrics, published_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(slug, title, category || 'Architecture', summary, content, req.user.name, JSON.stringify(metrics), now);
  res.status(201).json({ id: info.lastInsertRowid, slug });
});

app.post('/api/case-studies/:slug/comments', optionalAuth, (req, res) => {
  const cs = db.prepare('SELECT id FROM case_studies WHERE slug = ?').get(req.params.slug);
  if (!cs) return res.status(404).json({ error: 'Case study not found.' });

  const { body, authorName, authorRole = 'client' } = req.body || {};
  if (!body || !String(body).trim()) {
    return res.status(400).json({ error: 'Comment text is required.' });
  }

  const finalName = req.user ? req.user.name : (authorName || 'Guest Reader');
  const finalRole = req.user ? req.user.role : authorRole;
  const tier = req.user?.consultant ? req.user.consultant.tier : 0;
  const now = new Date().toISOString();

  const info = db.prepare(`
    INSERT INTO case_study_comments (case_study_id, user_id, author_name, author_role, author_tier, body, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(cs.id, req.user ? req.user.id : null, finalName, finalRole, tier, String(body).trim(), now);

  const comment = db.prepare('SELECT * FROM case_study_comments WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ comment });
});

// --- Customized Contact Us ---
app.post('/api/contact', (req, res) => {
  const {
    name,
    email,
    company = '',
    role = 'client',
    inquiryType = 'Platform Support',
    budgetRange = '',
    preferredTimezone = '',
    urgency = 'normal',
    referenceUrl = '',
    sourceChannel = 'footer_contact_page',
    message
  } = req.body || {};

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email, and message are required.' });
  }
  const now = new Date().toISOString();
  const info = db.prepare(`
    INSERT INTO contact_submissions (
      name, email, company, role, inquiry_type, budget_range, preferred_timezone,
      urgency, reference_url, source_channel, message, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)
  `).run(name, email, company, role, inquiryType, budgetRange, preferredTimezone, urgency, referenceUrl, sourceChannel, message, now);

  sendAdminEmail('admin_new_contact_enquiry', {
    name,
    email,
    company,
    inquiryType,
    notes: message
  });
  logEmail(email, name, 'support_template', {
    recipientName: name,
    subject: `We received your enquiry: ${inquiryType}`,
    intro: 'Thank you for contacting StackBridge support. Our support team will respond shortly.',
    notes: message
  });

  res.status(201).json({ id: info.lastInsertRowid, status: 'received' });
});

// --- 24/7 AI Support Chatbot ---
app.post('/api/chatbot/message', optionalAuth, async (req, res) => {
  try {
    const result = await handleChatTurn({
      message: req.body?.message,
      user: req.user
    });
    db.prepare(`
      INSERT INTO ai_usage_logs (user_id, query_text, matched_count, escalated, status, created_at)
      VALUES (?, ?, ?, 0, 'ok', ?)
    `).run(req.user?.id || null, String(req.body?.message || '').slice(0, 400), (result.recommendedConsultants || []).length, new Date().toISOString());
    res.json(result);
  } catch (err) {
    db.prepare(`
      INSERT INTO ai_usage_logs (user_id, query_text, matched_count, escalated, status, created_at)
      VALUES (?, ?, 0, 1, 'error', ?)
    `).run(req.user?.id || null, String(req.body?.message || '').slice(0, 400), new Date().toISOString());
    res.status(500).json({ error: err.message || 'Chatbot error' });
  }
});

app.post('/api/chatbot/create-lead', optionalAuth, (req, res) => {
  const {
    consultantIds = [],
    title,
    description,
    skills = [],
    budgetMin = 60,
    budgetMax = 160,
    preferredTimezone = 'America/New_York',
    targetDate = '',
    contactName,
    contactEmail,
    companyName = ''
  } = req.body || {};

  if (!Array.isArray(consultantIds) || consultantIds.length === 0) {
    return res.status(400).json({ error: 'Please select at least one consultant.' });
  }
  if (!contactName || !contactEmail) {
    return res.status(400).json({ error: 'Contact name and email are required to create a lead.' });
  }

  const created = createLeadFromChatbot({
    consultantIds,
    title,
    description,
    skills,
    budgetMin,
    budgetMax,
    preferredTimezone,
    targetDate,
    contactName,
    contactEmail,
    companyName,
    clientUserId: req.user ? req.user.id : null
  });

  logEmail(contactEmail, contactName, 'owner_ai_recommendations', {
    recipientName: contactName,
    projectTitle: title || 'AI Matched Architecture Request',
    matchCount: consultantIds.length
  });
  logEmail(contactEmail, contactName, 'owner_lead_assigned', {
    recipientName: contactName,
    consultantName: `${consultantIds.length} AI-recommended consultant(s)`,
    projectTitle: title || 'AI Matched Request'
  });

  res.status(201).json(created);
});

app.post('/api/chatbot/escalate', optionalAuth, (req, res) => {
  const { query = '', reason = 'User requested human support escalation from AI Advisor' } = req.body || {};
  sendAdminEmail('admin_ai_chatbot_escalation', {
    email: req.user?.email || 'visitor',
    name: req.user?.name || 'Visitor',
    notes: `${reason} — Query: ${String(query).slice(0, 240)}`
  });
  res.json({ ok: true });
});

// --- User Email Notifications Inbox ---
app.get('/api/my-emails', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT id, to_email, to_name, template_key, subject, html_body, status, created_at
    FROM email_logs
    WHERE LOWER(to_email) = LOWER(?)
    ORDER BY created_at DESC
    LIMIT 30
  `).all(req.user.email);
  res.json({ items: rows });
});

// --- Admin Control Center, Billing Automation & Branded Email Outbox ---
app.get('/api/admin/overview', requireAuth, requireRole('admin'), (_req, res) => {
  const consultants = db.prepare(`
    SELECT c.*, u.name, u.email FROM consultants c JOIN users u ON u.id = c.user_id ORDER BY c.tier DESC, c.registered_at DESC
  `).all().map(formatConsultantRow);
  const contacts = db.prepare('SELECT * FROM contact_submissions ORDER BY created_at DESC').all();
  const payments = db.prepare('SELECT * FROM payments ORDER BY created_at DESC LIMIT 50').all();
  const banners = db.prepare('SELECT * FROM banners ORDER BY id ASC').all();
  const emails = db.prepare('SELECT id, to_email, to_name, template_key, subject, status, delivery_info, design_key, audience, resend_count, created_at FROM email_logs ORDER BY created_at DESC LIMIT 80').all();

  res.json({
    consultants,
    contacts,
    payments,
    banners,
    emails
  });
});

app.post('/api/admin/run-billing-cycle', requireAuth, requireRole('admin'), (_req, res) => {
  const report = runRenewalAndDowngradeCycle();
  res.json(report);
});

app.get('/api/admin/email-preview/:templateKey', requireAuth, requireRole('admin'), (req, res) => {
  const { templateKey } = req.params;
  const sampleData = {
    name: 'Marcus Vance',
    email: 'marcus.vance@stackbridge.io',
    role: 'consultant',
    planName: 'Premium Consultant + Homepage Featured',
    tier: 3,
    tierName: 'Premium Consultant',
    homepageFeatured: true,
    leadFee: 5,
    directChatEnabled: true,
    expiresAt: new Date(Date.now() + 5 * 86400000).toISOString(),
    monthlyPriceUsd: 149,
    previousPlanName: 'Premium Consultant — Base',
    completedProjects: 7,
    recipientName: 'Maya Lin',
    clientName: 'Maya Lin',
    consultantName: 'Arjun Mehta',
    bookingDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    startTime: '11:00',
    endTime: '11:45',
    timezone: 'Asia/Kolkata',
    topic: 'FastAPI Concurrency & Connection Pool Review',
    feeAmount: 85,
    meetingLink: 'https://meet.stackbridge.local/room/sb-demo123',
    leadTitle: 'Audit AI-Generated Python Backend',
    sourceLabel: 'Get Matched Tool',
    skills: ['Python', 'FastAPI', 'PostgreSQL'],
    budgetMin: 100,
    budgetMax: 160,
    isFree: true
  };
  const rendered = renderEmailTemplate(templateKey, sampleData);
  res.json(rendered);
});

app.get('/api/admin/email-logs/:id', requireAuth, requireRole('admin'), (req, res) => {
  const row = db.prepare('SELECT * FROM email_logs WHERE id = ?').get(Number(req.params.id));
  if (!row) return res.status(404).json({ error: 'Email log not found.' });
  res.json({ email: row });
});

app.use('/api', clientRoutes);
app.use('/api', expertRoutes);
app.use('/api/admin', adminRoutes);

// Serve built frontend SPA when available
const CLIENT_DIST = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
}

if (require.main === module) {
  // Periodic background check for monthly renewal reminders, scheduled emails & automated downgrades
  setInterval(() => {
    try {
      runRenewalAndDowngradeCycle();
      runScheduledEmailSweep();
    } catch (err) {
      console.error('Billing/email cycle error:', err);
    }
  }, 15 * 60 * 1000);

  app.listen(PORT, () => {
    console.log(`StackBridge Technical Consultants Directory listening on http://localhost:${PORT}`);
  });
}

module.exports = { app };
