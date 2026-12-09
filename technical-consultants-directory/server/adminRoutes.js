const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');
const {
  db,
  parseJson,
  logEmail,
  sendAdminEmail,
  resendEmailById,
  logAudit,
  createNotification,
  getSavedSmtpSettings,
  getEmailBranding,
  getEmailTriggers,
  getEmailScheduleConfig,
  getUserNotificationPrefs
} = require('./db');
const { TIERS, getUnlockedMaxTier } = require('./constants');
const { requireAuth, requireRole, requireAdminScope } = require('./auth');
const {
  EMAIL_TEMPLATE_DESIGNS,
  EMAIL_EVENT_CATALOG,
  renderEmailTemplate
} = require('./emailTemplates');
const { getSmtpConfig, sendOutboundEmail } = require('./mailer');
const { runScheduledEmailSweep } = require('./automation');

const router = express.Router();

const ADMIN_ROLES = [
  { key: 'super_admin', label: 'Super Admin', scope: 'Complete platform access & admin role management' },
  { key: 'user_manager', label: 'User Manager', scope: 'Company owners and technical expert accounts' },
  { key: 'verification_admin', label: 'Verification Admin', scope: 'Expert profile & GitHub/LinkedIn verification' },
  { key: 'membership_admin', label: 'Membership Admin', scope: 'Plans, subscriptions, upgrades & featured listings' },
  { key: 'project_manager', label: 'Project Manager', scope: 'Categories, projects, leads, proposals & bookings' },
  { key: 'finance_admin', label: 'Finance Admin', scope: 'Payments, refunds & financial reports' },
  { key: 'content_manager', label: 'Content Manager', scope: 'Reviews, case studies, banners, email templates, AI & SEO' },
  { key: 'support_admin', label: 'Support Admin', scope: 'Contact enquiries & reported messaging moderation' }
];

// --- 3.1 Dashboard Overview (All Admin Roles) ---
router.get('/dashboard-overview', requireAuth, requireRole('admin'), (_req, res) => {
  const users = db.prepare('SELECT id, role, account_status, account_active, created_at FROM users').all();
  const consultants = db.prepare('SELECT id, tier, completed_projects, verification_status, homepage_featured FROM consultants').all();
  const leads = db.prepare('SELECT id, status, created_at FROM leads').all();
  const matches = db.prepare('SELECT id, unlocked, fee_paid FROM lead_matches').all();
  const bookings = db.prepare('SELECT id, status, fee_amount FROM bookings').all();
  const payments = db.prepare('SELECT id, purpose, amount, currency, status, gateway, created_at FROM payments').all();
  const refunds = db.prepare('SELECT id, status FROM refund_requests').all();

  const recentCutoff = Date.now() - 30 * 86400 * 1000;
  const sumRevenue = (predicate) =>
    payments
      .filter((p) => p.status === 'succeeded' && predicate(p))
      .reduce((acc, p) => acc + (p.currency === 'INR' ? Math.round(p.amount / 85) : p.amount), 0);

  res.json({
    adminRoles: ADMIN_ROLES,
    userStats: {
      totalUsers: users.length,
      totalClients: users.filter((u) => u.role === 'client').length,
      totalExperts: users.filter((u) => u.role === 'consultant').length,
      newlyRegistered30d: users.filter((u) => new Date(u.created_at).getTime() >= recentCutoff).length,
      activeUsers: users.filter((u) => u.account_status === 'active' && u.account_active !== 0).length,
      suspendedAccounts: users.filter((u) => u.account_status === 'suspended').length,
      pendingVerifications: consultants.filter((c) => c.verification_status === 'pending' || c.verification_status === 'submitted').length
    },
    businessStats: {
      totalProjects: leads.length,
      activeProjects: leads.filter((l) => !['Completed', 'Cancelled', 'Rejected', 'Draft'].includes(l.status)).length,
      completedProjects: consultants.reduce((sum, c) => sum + (c.completed_projects || 0), 0),
      totalLeads: leads.length,
      purchasedLeads: matches.filter((m) => m.unlocked === 1).length,
      upcomingBookings: bookings.filter((b) => b.status === 'confirmed').length,
      cancelledBookings: bookings.filter((b) => b.status === 'cancelled').length
    },
    financialStats: {
      membershipRevenueUsd: sumRevenue((p) => p.purpose === 'membership_upgrade'),
      leadRevenueUsd: sumRevenue((p) => p.purpose.includes('lead')),
      featuredRevenueUsd: sumRevenue((p) => p.purpose === 'homepage_featured'),
      projectPostRevenueUsd: sumRevenue((p) => p.purpose.includes('project')),
      consultationRecords: bookings.filter((b) => b.status !== 'cancelled').length,
      refundRequestsCount: refunds.length,
      failedPaymentsCount: payments.filter((p) => p.status === 'failed').length
    }
  });
});

// --- 3.2, 3.3, 3.4 User, Company Owner & Technical Expert Management ---
router.get('/users', requireAuth, requireAdminScope('user_manager', 'verification_admin', 'support_admin'), (req, res) => {
  const { role = '', status = '', location = '', tier = '', verification = '' } = req.query;
  const rows = db.prepare(`
    SELECT u.id, u.email, u.name, u.role, u.country, u.timezone, u.company,
           u.location, u.phone, u.industry, u.website, u.company_size, u.company_verified,
           u.admin_role, u.account_status, u.account_active, u.messaging_suspended, u.created_at,
           c.id AS consultant_id, c.slug, c.headline, c.tier, c.completed_projects,
           c.verification_status, c.profile_verified, c.github_url, c.linkedin_url,
           c.hourly_min, c.hourly_max, c.homepage_featured, c.skills, c.experience
    FROM users u
    LEFT JOIN consultants c ON c.user_id = u.id
    ORDER BY u.created_at DESC
  `).all();

  const filtered = rows.filter((r) => {
    if (role && r.role !== role) return false;
    if (status && r.account_status !== status) return false;
    if (location && !`${r.country} ${r.location}`.toLowerCase().includes(String(location).toLowerCase())) return false;
    if (tier && Number(r.tier) !== Number(tier)) return false;
    if (verification && r.verification_status !== verification) return false;
    return true;
  }).map((r) => ({
    ...r,
    skills: parseJson(r.skills, []),
    messagingSuspended: Boolean(r.messaging_suspended),
    companyVerified: Boolean(r.company_verified),
    profileVerified: Boolean(r.profile_verified)
  }));

  res.json({ items: filtered });
});

router.post('/users', requireAuth, requireAdminScope('user_manager'), (req, res) => {
  const {
    name,
    email,
    password = 'DemoPassword123!',
    role = 'client',
    company = '',
    country = 'US',
    timezone = 'America/New_York',
    adminRole = 'support_admin',
    skills = ['Python', 'Architecture'],
    experience = ''
  } = req.body || {};

  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required.' });
  }
  const cleanEmail = String(email).trim().toLowerCase();
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (exists) return res.status(409).json({ error: 'Email already exists.' });

  const safeRole = ['client', 'consultant', 'admin'].includes(role) ? role : 'client';
  const now = new Date().toISOString();
  const hash = bcrypt.hashSync(String(password), 10);

  const info = db.prepare(`
    INSERT INTO users (email, password_hash, name, role, country, timezone, company, admin_role, account_status, account_active, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', 1, ?)
  `).run(cleanEmail, hash, name.trim(), safeRole, country, timezone, company, safeRole === 'admin' ? adminRole : 'super_admin', now);

  const userId = info.lastInsertRowid;

  if (safeRole === 'consultant') {
    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${userId}`;
    const initials = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'TC';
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
    const parsedSkills = Array.isArray(skills) ? skills : String(skills).split(',').map((s) => s.trim()).filter(Boolean);
    db.prepare(`
      INSERT INTO consultants (
        user_id, slug, headline, role_type, bio, experience, documentation_standards,
        main_category, sub_categories, sub_sub_categories, skills, languages_spoken,
        location_city, location_country, timezone, hourly_min, hourly_max, consultation_fee,
        github_url, linkedin_url, profile_verified, completed_projects, tier, plan_code,
        homepage_featured, subscription_status, account_status, registered_at, weekly_schedule, avatar_initials
      ) VALUES (?, ?, ?, 'Technical Consultant', ?, ?, '', 'Consultants', '["Python"]', '["FastAPI"]', ?, '["English"]', '', ?, ?, 80, 140, 60, '', '', 0, 0, 1, 'tier1_standard', 0, 'active', 'active', ?, ?, ?)
    `).run(userId, slug, `${name} — Technical Consultant`, experience || 'Admin-created expert account', experience, JSON.stringify(parsedSkills), country, timezone, now, defaultSchedule, initials);
  }

  logAudit(req.user, 'create_user', 'user', userId, `Created ${safeRole} account (${cleanEmail})`);
  res.status(201).json({ id: Number(userId) });
});

router.patch('/users/:id', requireAuth, requireAdminScope('user_manager', 'verification_admin', 'membership_admin', 'support_admin'), (req, res) => {
  const userId = Number(req.params.id);
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!target) return res.status(404).json({ error: 'User not found.' });

  const b = req.body || {};
  const nextStatus = b.accountStatus ?? target.account_status;
  const nextActive = nextStatus === 'deleted' || nextStatus === 'suspended' ? 0 : 1;

  db.prepare(`
    UPDATE users
    SET name = ?, company = ?, country = ?, location = ?, industry = ?, website = ?,
        account_status = ?, account_active = ?, messaging_suspended = ?, company_verified = ?,
        admin_role = ?
    WHERE id = ?
  `).run(
    b.name ?? target.name,
    b.company ?? target.company,
    b.country ?? target.country,
    b.location ?? target.location,
    b.industry ?? target.industry,
    b.website ?? target.website,
    nextStatus,
    nextActive,
    b.messagingSuspended !== undefined ? (b.messagingSuspended ? 1 : 0) : target.messaging_suspended,
    b.companyVerified !== undefined ? (b.companyVerified ? 1 : 0) : target.company_verified,
    b.adminRole ?? target.admin_role,
    userId
  );

  if (target.role === 'consultant') {
    db.prepare('UPDATE consultants SET account_status = ? WHERE user_id = ?').run(
      nextStatus === 'active' ? 'active' : 'inactive',
      userId
    );
  }

  if (b.resetPassword) {
    const tempPass = 'TempReset2026!';
    const hash = bcrypt.hashSync(tempPass, 10);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, userId);
    logEmail(target.email, target.name, 'welcome', {
      name: target.name,
      email: target.email,
      role: target.role
    });
  }

  logAudit(req.user, 'update_user', 'user', userId, `Updated user ${target.email} (status=${nextStatus})`);
  res.json({ ok: true });
});

// Soft delete preserving business & financial history
router.delete('/users/:id', requireAuth, requireAdminScope('user_manager'), (req, res) => {
  const userId = Number(req.params.id);
  const target = db.prepare('SELECT email FROM users WHERE id = ?').get(userId);
  if (!target) return res.status(404).json({ error: 'User not found.' });
  db.prepare("UPDATE users SET account_status = 'deleted', account_active = 0 WHERE id = ?").run(userId);
  db.prepare("UPDATE consultants SET account_status = 'inactive', profile_visibility = 'private' WHERE user_id = ?").run(userId);
  logAudit(req.user, 'soft_delete_user', 'user', userId, `Soft-deleted user ${target.email}`);
  res.json({ ok: true });
});

router.get('/users/:id/activity', requireAuth, requireAdminScope('user_manager', 'finance_admin'), (req, res) => {
  const userId = Number(req.params.id);
  const projects = db.prepare('SELECT id, title, status, created_at FROM leads WHERE client_user_id = ?').all(userId);
  const payments = db.prepare('SELECT id, purpose, amount, currency, status, gateway, created_at FROM payments WHERE user_id = ?').all(userId);
  const bookings = db.prepare('SELECT id, booking_date, start_time, status, topic FROM bookings WHERE client_user_id = ?').all(userId);
  res.json({ projects, payments, bookings });
});

// --- 3.4 & 3.5 Technical Expert Verification & Corrections ---
router.get('/verifications', requireAuth, requireAdminScope('verification_admin', 'user_manager'), (_req, res) => {
  const experts = db.prepare(`
    SELECT c.*, u.name, u.email, u.country, u.account_status
    FROM consultants c
    JOIN users u ON u.id = c.user_id
    ORDER BY CASE c.verification_status WHEN 'submitted' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END, c.registered_at DESC
  `).all().map((c) => ({
    ...c,
    skills: parseJson(c.skills, []),
    profileVerified: Boolean(c.profile_verified)
  }));
  const history = db.prepare(`
    SELECT vh.*, u.name AS admin_name
    FROM verification_history vh
    LEFT JOIN users u ON u.id = vh.admin_user_id
    ORDER BY vh.created_at DESC LIMIT 40
  `).all();
  res.json({ experts, history });
});

router.patch('/experts/:consultantId', requireAuth, requireAdminScope('verification_admin', 'user_manager', 'membership_admin'), (req, res) => {
  const cid = Number(req.params.consultantId);
  const cRow = db.prepare('SELECT c.*, u.email, u.name FROM consultants c JOIN users u ON u.id = c.user_id WHERE c.id = ?').get(cid);
  if (!cRow) return res.status(404).json({ error: 'Consultant not found.' });

  const b = req.body || {};
  const nextProjects = b.completedProjects !== undefined ? Math.max(0, Number(b.completedProjects)) : cRow.completed_projects;
  const nextVerification = b.verificationStatus ?? cRow.verification_status;
  const nextProfileVerified = nextVerification === 'approved' ? 1 : nextVerification === 'rejected' || nextVerification === 'pending' ? 0 : cRow.profile_verified;

  // Backend-controlled tier updates
  let nextTier = cRow.tier;
  if (b.tier !== undefined) {
    nextTier = Math.min(4, Math.max(1, Number(b.tier)));
  }

  db.prepare(`
    UPDATE consultants
    SET headline = ?, completed_projects = ?, tier = ?,
        verification_status = ?, profile_verified = ?, verification_notes = ?,
        github_url = ?, linkedin_url = ?, homepage_featured = ?, featured_order = ?
    WHERE id = ?
  `).run(
    b.headline ?? cRow.headline,
    nextProjects,
    nextTier,
    nextVerification,
    nextProfileVerified,
    b.verificationNotes ?? cRow.verification_notes,
    b.githubUrl ?? cRow.github_url,
    b.linkedinUrl ?? cRow.linkedin_url,
    b.homepageFeatured !== undefined ? (b.homepageFeatured ? 1 : 0) : cRow.homepage_featured,
    b.featuredOrder !== undefined ? Number(b.featuredOrder) : cRow.featured_order,
    cid
  );

  if (b.verificationStatus) {
    db.prepare(`
      INSERT INTO verification_history (consultant_id, decision, notes, admin_user_id, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(cid, b.verificationStatus, b.verificationNotes || '', req.user.id, new Date().toISOString());

    createNotification(
      cRow.user_id,
      'verification',
      `Profile verification: ${b.verificationStatus}`,
      b.verificationNotes || `Admin updated your verification status to ${b.verificationStatus}.`
    );

    if (b.verificationStatus === 'approved') {
      logEmail(cRow.email, cRow.name, 'expert_profile_approved', {
        recipientName: cRow.name,
        notes: b.verificationNotes || 'Verified GitHub & LinkedIn links'
      });
    } else if (b.verificationStatus === 'rejected') {
      logEmail(cRow.email, cRow.name, 'expert_profile_rejected', {
        recipientName: cRow.name,
        reason: b.verificationNotes || 'Please review profile accuracy and resubmit.'
      });
    } else if (b.verificationStatus === 'resubmission_requested') {
      logEmail(cRow.email, cRow.name, 'expert_additional_info_required', {
        recipientName: cRow.name,
        notes: b.verificationNotes || 'Additional verification documents or profile links requested.'
      });
    }
  }

  if (b.tier !== undefined && nextTier !== cRow.tier) {
    const tierInfo = TIERS[nextTier] || TIERS[1];
    logEmail(cRow.email, cRow.name, 'expert_membership_activated', {
      recipientName: cRow.name,
      planName: tierInfo.name,
      tier: nextTier,
      tierName: tierInfo.name
    });
  }

  logAudit(req.user, 'update_expert', 'consultant', cid, `Updated ${cRow.name} (tier=${nextTier}, projects=${nextProjects}, verification=${nextVerification})`);
  res.json({ ok: true, unlockedMaxTier: getUnlockedMaxTier(nextProjects) });
});

router.delete('/portfolios/:portfolioId', requireAuth, requireAdminScope('verification_admin', 'content_manager'), (req, res) => {
  const pid = Number(req.params.portfolioId);
  db.prepare('DELETE FROM portfolios WHERE id = ?').run(pid);
  logAudit(req.user, 'remove_portfolio', 'portfolio', pid, 'Removed misleading or policy-violating portfolio entry');
  res.json({ ok: true });
});

// --- 3.6 Membership Plans & Featured Listings ---
router.get('/memberships', requireAuth, requireAdminScope('membership_admin', 'finance_admin'), (_req, res) => {
  const plans = db.prepare('SELECT * FROM membership_plans_config ORDER BY tier ASC, homepage_featured ASC').all().map((p) => ({
    ...p,
    benefits: parseJson(p.benefits_json, []),
    homepageFeatured: Boolean(p.homepage_featured),
    directChatEnabled: Boolean(p.direct_chat_enabled),
    active: Boolean(p.active)
  }));
  const subscriptions = db.prepare(`
    SELECT c.id, c.user_id, u.name, u.email, c.tier, c.plan_code, c.completed_projects,
           c.homepage_featured, c.featured_order, c.subscription_status, c.subscription_expires_at,
           c.registered_at
    FROM consultants c JOIN users u ON u.id = c.user_id
    ORDER BY c.tier DESC, c.featured_order ASC, c.registered_at DESC
  `).all();
  res.json({ plans, subscriptions });
});

router.put('/memberships/:code', requireAuth, requireAdminScope('membership_admin'), (req, res) => {
  const code = req.params.code;
  const existing = db.prepare('SELECT * FROM membership_plans_config WHERE code = ?').get(code);
  if (!existing) return res.status(404).json({ error: 'Plan not found.' });
  const b = req.body || {};
  db.prepare(`
    UPDATE membership_plans_config
    SET name = ?, monthly_price_usd = ?, lead_unlock_fee_usd = ?,
        direct_chat_enabled = ?, min_completed_projects = ?, active = ?, benefits_json = ?
    WHERE code = ?
  `).run(
    b.name ?? existing.name,
    Number(b.monthlyPriceUsd ?? existing.monthly_price_usd),
    Number(b.leadUnlockFeeUsd ?? existing.lead_unlock_fee_usd),
    b.directChatEnabled !== undefined ? (b.directChatEnabled ? 1 : 0) : existing.direct_chat_enabled,
    Number(b.minCompletedProjects ?? existing.min_completed_projects),
    b.active !== undefined ? (b.active ? 1 : 0) : existing.active,
    JSON.stringify(Array.isArray(b.benefits) ? b.benefits : parseJson(existing.benefits_json, [])),
    code
  );
  logAudit(req.user, 'update_membership_plan', 'membership_plan', code, `Updated plan ${code}`);
  if (b.notifyMembers) {
    const subs = db.prepare(`
      SELECT u.email, u.name FROM consultants c JOIN users u ON u.id = c.user_id
      WHERE c.tier = ? AND c.account_status = 'active' LIMIT 5
    `).all(existing.tier);
    for (const s of subs) {
      logEmail(s.email, s.name, 'expert_membership_benefits_updated', {
        recipientName: s.name,
        planName: b.name ?? existing.name
      });
    }
  }
  res.json({ ok: true });
});

// --- 3.7 Category & Skills Management ---
router.get('/categories', requireAuth, requireAdminScope('project_manager', 'content_manager'), (_req, res) => {
  const items = db.prepare('SELECT * FROM platform_categories ORDER BY sort_order ASC, id ASC').all().map((c) => ({
    ...c,
    skills: parseJson(c.skills_json, []),
    active: Boolean(c.active)
  }));
  res.json({ items });
});

router.post('/categories', requireAuth, requireAdminScope('project_manager', 'content_manager'), (req, res) => {
  const { mainCategory = 'Consultants', subCategory, skills = [], sortOrder = 10 } = req.body || {};
  if (!subCategory) return res.status(400).json({ error: 'Subcategory name is required.' });
  const skillArr = Array.isArray(skills) ? skills : String(skills).split(',').map((s) => s.trim()).filter(Boolean);
  const info = db.prepare(`
    INSERT INTO platform_categories (main_category, sub_category, skills_json, sort_order, active, created_at)
    VALUES (?, ?, ?, ?, 1, ?)
  `).run(mainCategory, subCategory.trim(), JSON.stringify(skillArr), Number(sortOrder) || 10, new Date().toISOString());
  logAudit(req.user, 'create_category', 'category', info.lastInsertRowid, `Added ${mainCategory} > ${subCategory}`);
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

router.put('/categories/:id', requireAuth, requireAdminScope('project_manager', 'content_manager'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM platform_categories WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Category not found.' });
  const b = req.body || {};
  const skillArr = Array.isArray(b.skills)
    ? b.skills
    : typeof b.skills === 'string'
    ? b.skills.split(',').map((s) => s.trim()).filter(Boolean)
    : parseJson(existing.skills_json, []);
  db.prepare(`
    UPDATE platform_categories SET main_category = ?, sub_category = ?, skills_json = ?, sort_order = ?, active = ? WHERE id = ?
  `).run(
    b.mainCategory ?? existing.main_category,
    b.subCategory ?? existing.sub_category,
    JSON.stringify(skillArr),
    Number(b.sortOrder ?? existing.sort_order),
    b.active !== undefined ? (b.active ? 1 : 0) : existing.active,
    id
  );
  logAudit(req.user, 'update_category', 'category', id, `Updated category ${b.subCategory ?? existing.sub_category}`);
  res.json({ ok: true });
});

router.delete('/categories/:id', requireAuth, requireAdminScope('project_manager', 'content_manager'), (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM platform_categories WHERE id = ?').run(id);
  logAudit(req.user, 'delete_category', 'category', id, 'Removed unused category');
  res.json({ ok: true });
});

// --- 3.8 Project Management ---
router.get('/projects', requireAuth, requireAdminScope('project_manager'), (_req, res) => {
  const rows = db.prepare(`
    SELECT l.*, u.name AS owner_name, u.email AS owner_email, u.company AS owner_company
    FROM leads l LEFT JOIN users u ON u.id = l.client_user_id
    ORDER BY l.created_at DESC
  `).all().map((l) => ({
    ...l,
    skills: parseJson(l.skills, []),
    proposalCount: db.prepare('SELECT COUNT(*) AS cnt FROM proposals WHERE lead_id = ?').get(l.id)?.cnt || 0,
    assignedCount: db.prepare('SELECT COUNT(*) AS cnt FROM engagements WHERE lead_id = ?').get(l.id)?.cnt || 0
  }));
  res.json({ items: rows });
});

router.post('/projects', requireAuth, requireAdminScope('project_manager'), (req, res) => {
  const { title, description, subCategory = 'Python', skills = [], budgetMin = 80, budgetMax = 150, contactName = 'Admin Support', contactEmail = 'support@stackbridge.io', companyName = 'StackBridge Client', status = 'Published' } = req.body || {};
  if (!title || !description) return res.status(400).json({ error: 'Title and description are required.' });
  const parsedSkills = Array.isArray(skills) ? skills : String(skills).split(',').map((s) => s.trim()).filter(Boolean);
  const info = db.prepare(`
    INSERT INTO leads (
      source, title, description, main_category, sub_category, skills,
      budget_min, budget_max, contact_name, contact_email, company_name, status, created_at
    ) VALUES ('admin_created', ?, ?, 'Consultants', ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(title, description, subCategory, JSON.stringify(parsedSkills), Number(budgetMin), Number(budgetMax), contactName, contactEmail, companyName, status, new Date().toISOString());
  logAudit(req.user, 'create_project', 'project', info.lastInsertRowid, `Created project "${title}"`);
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

router.patch('/projects/:id', requireAuth, requireAdminScope('project_manager'), (req, res) => {
  const id = Number(req.params.id);
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(id);
  if (!lead) return res.status(404).json({ error: 'Project not found.' });
  const b = req.body || {};
  const nextStatus = b.status ?? lead.status;
  db.prepare('UPDATE leads SET title = ?, description = ?, status = ?, budget_min = ?, budget_max = ? WHERE id = ?').run(
    b.title ?? lead.title,
    b.description ?? lead.description,
    nextStatus,
    Number(b.budgetMin ?? lead.budget_min),
    Number(b.budgetMax ?? lead.budget_max),
    id
  );
  if (nextStatus !== lead.status && lead.contact_email) {
    const nextTitle = b.title ?? lead.title;
    if (nextStatus === 'Published' || nextStatus === 'Receiving proposals') {
      logEmail(lead.contact_email, lead.contact_name, 'owner_project_approved', {
        recipientName: lead.contact_name,
        projectTitle: nextTitle
      });
      logEmail(lead.contact_email, lead.contact_name, 'owner_project_published', {
        recipientName: lead.contact_name,
        projectTitle: nextTitle
      });
      const experts = db.prepare(`
        SELECT u.email, u.name FROM consultants c JOIN users u ON u.id = c.user_id
        WHERE c.account_status = 'active' ORDER BY c.tier DESC LIMIT 3
      `).all();
      for (const ex of experts) {
        logEmail(ex.email, ex.name, 'expert_new_project_posted', {
          recipientName: ex.name,
          projectTitle: nextTitle
        });
      }
    } else if (nextStatus === 'Rejected') {
      logEmail(lead.contact_email, lead.contact_name, 'owner_project_rejected', {
        recipientName: lead.contact_name,
        projectTitle: nextTitle,
        reason: b.reason || 'Please refine scope/budget clarity before republishing.'
      });
    } else if (nextStatus === 'Completed') {
      logEmail(lead.contact_email, lead.contact_name, 'owner_project_completed', {
        recipientName: lead.contact_name,
        projectTitle: nextTitle
      });
    } else if (nextStatus === 'Cancelled') {
      logEmail(lead.contact_email, lead.contact_name, 'owner_project_cancelled', {
        recipientName: lead.contact_name,
        projectTitle: nextTitle
      });
    } else {
      logEmail(lead.contact_email, lead.contact_name, 'owner_project_status_updated', {
        recipientName: lead.contact_name,
        projectTitle: nextTitle,
        status: nextStatus
      });
    }
  }
  logAudit(req.user, 'update_project', 'project', id, `Updated project status to ${nextStatus}`);
  res.json({ ok: true });
});

router.delete('/projects/:id', requireAuth, requireAdminScope('project_manager'), (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM leads WHERE id = ?').run(id);
  logAudit(req.user, 'remove_project', 'project', id, 'Removed inappropriate/spam project');
  res.json({ ok: true });
});

// --- 3.9 Lead Management ---
router.get('/leads', requireAuth, requireAdminScope('project_manager'), (_req, res) => {
  const leads = db.prepare('SELECT * FROM leads ORDER BY created_at DESC').all();
  const items = leads.map((l) => {
    const matches = db.prepare(`
      SELECT lm.*, u.name AS consultant_name, c.tier, c.slug
      FROM lead_matches lm
      JOIN consultants c ON c.id = lm.consultant_id
      JOIN users u ON u.id = c.user_id
      WHERE lm.lead_id = ?
    `).all(l.id);
    return {
      ...l,
      skills: parseJson(l.skills, []),
      matches
    };
  });
  res.json({ items });
});

router.post('/leads/:id/assign', requireAuth, requireAdminScope('project_manager'), (req, res) => {
  const leadId = Number(req.params.id);
  const { consultantId, freeLead = false } = req.body || {};
  const cRow = db.prepare('SELECT c.id, c.tier, u.email, u.name FROM consultants c JOIN users u ON u.id = c.user_id WHERE c.id = ?').get(Number(consultantId));
  if (!cRow) return res.status(404).json({ error: 'Consultant not found.' });
  const lead = db.prepare('SELECT title, contact_email, contact_name FROM leads WHERE id = ?').get(leadId);
  db.prepare(`
    INSERT OR IGNORE INTO lead_matches (lead_id, consultant_id, match_source, unlocked, fee_paid, lead_status, created_at)
    VALUES (?, ?, 'admin_assigned', ?, 0, 'New', ?)
  `).run(leadId, cRow.id, freeLead || cRow.tier === 4 ? 1 : 0, new Date().toISOString());
  logEmail(cRow.email, cRow.name, 'expert_new_lead_assigned', {
    recipientName: cRow.name,
    leadTitle: lead?.title || `Lead #${leadId}`
  });
  if (lead?.contact_email) {
    logEmail(lead.contact_email, lead.contact_name, 'owner_lead_assigned', {
      recipientName: lead.contact_name,
      consultantName: cRow.name,
      projectTitle: lead.title
    });
  }
  logAudit(req.user, 'assign_lead', 'lead', leadId, `Assigned lead #${leadId} to consultant #${cRow.id}`);
  res.json({ ok: true });
});

// --- 3.10 Proposal Management (Read & Moderate only; no accepting on client's behalf) ---
router.get('/proposals', requireAuth, requireAdminScope('project_manager', 'support_admin'), (_req, res) => {
  const items = db.prepare(`
    SELECT p.*, l.title AS project_title, u.name AS consultant_name, c.tier
    FROM proposals p
    JOIN leads l ON l.id = p.lead_id
    JOIN consultants c ON c.id = p.consultant_id
    JOIN users u ON u.id = c.user_id
    ORDER BY p.created_at DESC
  `).all();
  res.json({ items });
});

router.patch('/proposals/:id/moderate', requireAuth, requireAdminScope('project_manager', 'support_admin'), (req, res) => {
  const id = Number(req.params.id);
  const { flagged, moderationNotes, remove } = req.body || {};
  if (remove) {
    db.prepare('DELETE FROM proposals WHERE id = ?').run(id);
    logAudit(req.user, 'remove_proposal', 'proposal', id, moderationNotes || 'Removed spam/abusive proposal');
    return res.json({ ok: true });
  }
  db.prepare('UPDATE proposals SET flagged = ?, moderation_notes = ? WHERE id = ?').run(
    flagged ? 1 : 0,
    moderationNotes || '',
    id
  );
  logAudit(req.user, 'moderate_proposal', 'proposal', id, `Flagged=${Boolean(flagged)} (${moderationNotes || ''})`);
  res.json({ ok: true });
});

// --- 3.11 Booking Management ---
router.get('/bookings', requireAuth, requireAdminScope('project_manager', 'support_admin'), (_req, res) => {
  const items = db.prepare(`
    SELECT b.*, cu.name AS consultant_name, c.tier AS consultant_tier
    FROM bookings b
    JOIN consultants c ON c.id = b.consultant_id
    JOIN users cu ON cu.id = c.user_id
    ORDER BY b.booking_date DESC, b.start_time DESC
  `).all();
  res.json({ items });
});

// --- 3.12 Messaging Moderation (Privacy-guarded: reported conversations only, audit logged) ---
router.get('/message-reports', requireAuth, requireAdminScope('support_admin'), (req, res) => {
  const reports = db.prepare(`
    SELECT mr.*, u.name AS reporter_name, m.body AS reported_message_body, m.sender_user_id, m.recipient_user_id
    FROM message_reports mr
    LEFT JOIN users u ON u.id = mr.reporter_user_id
    LEFT JOIN messages m ON m.id = mr.message_id
    ORDER BY mr.created_at DESC
  `).all();
  logAudit(req.user, 'view_message_reports', 'message_reports', 'list', 'Viewed reported conversations queue');
  res.json({ items: reports });
});

router.patch('/message-reports/:id', requireAuth, requireAdminScope('support_admin'), (req, res) => {
  const id = Number(req.params.id);
  const { status = 'resolved', resolutionNotes = '', suspendSenderId = null } = req.body || {};
  db.prepare('UPDATE message_reports SET status = ?, resolution_notes = ?, resolved_by_admin_id = ? WHERE id = ?').run(
    status,
    resolutionNotes,
    req.user.id,
    id
  );
  if (suspendSenderId) {
    db.prepare('UPDATE users SET messaging_suspended = 1 WHERE id = ?').run(Number(suspendSenderId));
  }
  logAudit(req.user, 'moderate_message_report', 'message_report', id, `Status=${status}, suspendUser=${suspendSenderId || 'none'}`);
  res.json({ ok: true });
});

// --- 3.13 Payment & Refund Management (No gateway tampering) ---
router.get('/payments', requireAuth, requireAdminScope('finance_admin', 'membership_admin'), (_req, res) => {
  const payments = db.prepare(`
    SELECT p.*, u.name AS user_name, u.email AS user_email
    FROM payments p LEFT JOIN users u ON u.id = p.user_id
    ORDER BY p.created_at DESC
  `).all();
  const refunds = db.prepare(`
    SELECT rf.*, u.name AS user_name, u.email AS user_email, p.purpose, p.amount, p.currency, p.gateway_payment_id
    FROM refund_requests rf
    JOIN users u ON u.id = rf.user_id
    JOIN payments p ON p.id = rf.payment_id
    ORDER BY rf.created_at DESC
  `).all();
  res.json({ payments, refunds });
});

router.patch('/refunds/:id', requireAuth, requireAdminScope('finance_admin'), (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  if (!['approved', 'rejected', 'processed'].includes(status)) {
    return res.status(400).json({ error: 'Invalid refund decision.' });
  }
  const rf = db.prepare(`
    SELECT rf.*, u.email, u.name, u.role, p.currency, p.amount
    FROM refund_requests rf
    JOIN users u ON u.id = rf.user_id
    JOIN payments p ON p.id = rf.payment_id
    WHERE rf.id = ?
  `).get(id);
  db.prepare('UPDATE refund_requests SET status = ? WHERE id = ?').run(status, id);
  if (rf && (status === 'approved' || status === 'processed')) {
    logEmail(
      rf.email,
      rf.name,
      rf.role === 'consultant' ? 'expert_refund_processed' : 'owner_refund_completed',
      {
        recipientName: rf.name,
        paymentId: rf.payment_id,
        currency: rf.currency,
        amount: rf.amount
      }
    );
  }
  logAudit(req.user, 'update_refund_request', 'refund_request', id, `Marked refund request ${status}`);
  res.json({ ok: true });
});

// --- 3.15 Reviews Moderation (Cannot create fake reviews or edit scores) ---
router.get('/reviews', requireAuth, requireAdminScope('content_manager', 'support_admin'), (_req, res) => {
  const items = db.prepare(`
    SELECT r.*, cu.name AS consultant_name
    FROM reviews r
    JOIN consultants c ON c.id = r.consultant_id
    JOIN users cu ON cu.id = c.user_id
    ORDER BY r.created_at DESC
  `).all();
  res.json({ items });
});

router.patch('/reviews/:id/moderate', requireAuth, requireAdminScope('content_manager', 'support_admin'), (req, res) => {
  const id = Number(req.params.id);
  const { moderationStatus = 'approved', flagReason = '', approveReply = false } = req.body || {};
  db.prepare('UPDATE reviews SET moderation_status = ?, flag_reason = ? WHERE id = ?').run(
    moderationStatus,
    flagReason,
    id
  );
  if (approveReply) {
    db.prepare("UPDATE reviews SET reply_status = 'approved' WHERE id = ?").run(id);
  }
  logAudit(req.user, 'moderate_review', 'review', id, `Moderation=${moderationStatus}, approveReply=${approveReply}`);
  res.json({ ok: true });
});

// --- 3.16 Case Studies & Blog Management ---
router.get('/case-studies', requireAuth, requireAdminScope('content_manager'), (_req, res) => {
  const items = db.prepare('SELECT * FROM case_studies ORDER BY published_at DESC').all().map((cs) => ({
    ...cs,
    metrics: parseJson(cs.metrics, []),
    tags: parseJson(cs.tags, [])
  }));
  const comments = db.prepare(`
    SELECT csc.*, cs.title AS case_study_title
    FROM case_study_comments csc
    JOIN case_studies cs ON cs.id = csc.case_study_id
    ORDER BY csc.created_at DESC
  `).all();
  res.json({ items, comments });
});

router.patch('/case-studies/:id', requireAuth, requireAdminScope('content_manager'), (req, res) => {
  const id = Number(req.params.id);
  const cs = db.prepare('SELECT * FROM case_studies WHERE id = ?').get(id);
  if (!cs) return res.status(404).json({ error: 'Case study not found.' });
  const b = req.body || {};
  db.prepare(`
    UPDATE case_studies SET title = ?, category = ?, summary = ?, content = ?, status = ?, seo_title = ?, seo_description = ? WHERE id = ?
  `).run(
    b.title ?? cs.title,
    b.category ?? cs.category,
    b.summary ?? cs.summary,
    b.content ?? cs.content,
    b.status ?? cs.status,
    b.seoTitle ?? cs.seo_title,
    b.seoDescription ?? cs.seo_description,
    id
  );
  logAudit(req.user, 'update_case_study', 'case_study', id, `Updated "${b.title ?? cs.title}" (status=${b.status ?? cs.status})`);
  res.json({ ok: true });
});

router.delete('/case-study-comments/:id', requireAuth, requireAdminScope('content_manager', 'support_admin'), (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM case_study_comments WHERE id = ?').run(id);
  logAudit(req.user, 'delete_case_study_comment', 'comment', id, 'Removed inappropriate comment');
  res.json({ ok: true });
});

// --- 3.17 Banner Advertisements ---
router.post('/banners', requireAuth, requireAdminScope('content_manager', 'membership_admin'), (req, res) => {
  const { slotKey, title, subtitle, ctaText = 'Learn More', ctaUrl = '/', sponsorName = 'StackBridge Partner', badgeLabel = 'Sponsored', imageUrl = '', startDate = '', endDate = '', active = true } = req.body || {};
  if (!slotKey || !title) return res.status(400).json({ error: 'Slot key and title are required.' });
  db.prepare(`
    INSERT INTO banners (slot_key, title, subtitle, cta_text, cta_url, sponsor_name, badge_label, image_url, start_date, end_date, active, impressions, clicks)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)
    ON CONFLICT(slot_key) DO UPDATE SET title = excluded.title, subtitle = excluded.subtitle, cta_text = excluded.cta_text, cta_url = excluded.cta_url, sponsor_name = excluded.sponsor_name, badge_label = excluded.badge_label, image_url = excluded.image_url, start_date = excluded.start_date, end_date = excluded.end_date, active = excluded.active
  `).run(slotKey, title, subtitle || '', ctaText, ctaUrl, sponsorName, badgeLabel, imageUrl, startDate, endDate, active ? 1 : 0);
  logAudit(req.user, 'upsert_banner', 'banner', slotKey, `Updated banner ${slotKey}`);
  res.json({ ok: true });
});

// --- 3.18 Email Templates & Notifications ---
router.get('/email-templates', requireAuth, requireAdminScope('content_manager', 'support_admin'), (_req, res) => {
  const overrides = db.prepare('SELECT * FROM email_template_overrides').all();
  const oMap = new Map(overrides.map((o) => [o.template_key, o]));
  const branding = getEmailBranding();
  const sampleData = {
    name: 'Arjun Mehta',
    recipientName: 'Maya Lin',
    email: 'maya.lin@acmesaas.io',
    role: 'client',
    company: 'AcmeSaaS Inc',
    projectTitle: 'Multi-Region FastAPI Migration',
    leadTitle: 'Multi-Region FastAPI Migration',
    leadStatus: 'Shortlisted',
    status: 'Published',
    planName: 'Exclusive Partner Plan',
    tier: 4,
    unlockedTier: 4,
    tierName: 'Exclusive Partner',
    clientName: 'Maya Lin',
    consultantName: 'Arjun Mehta',
    senderName: 'Maya Lin',
    rating: 5,
    matchCount: 3,
    bookingDate: new Date().toISOString().slice(0, 10),
    startTime: '11:00',
    endTime: '11:45',
    timezone: 'America/New_York',
    amount: 149,
    currency: 'USD',
    gateway: 'Stripe',
    gatewayPaymentId: 'pi_stripe_demo123',
    paymentId: 104,
    bookingId: 22,
    meetingLink: 'https://meet.stackbridge.local/room/sb-demo',
    date: new Date().toISOString().slice(0, 10),
    verificationCode: 'VERIFY88',
    resetCode: 'RESET42'
  };

  const items = EMAIL_EVENT_CATALOG.map((meta) => {
    const ov = oMap.get(meta.key);
    const preview = renderEmailTemplate(meta.key, sampleData, branding, ov);
    return {
      ...meta,
      designLabel: EMAIL_TEMPLATE_DESIGNS[meta.designKey]?.label || meta.designKey,
      subjectOverride: ov?.subject_override || '',
      introOverride: ov?.intro_override || '',
      previewSubject: preview.subject,
      previewHtml: preview.html
    };
  });

  // Include any custom admin-created template keys
  const knownKeys = new Set(EMAIL_EVENT_CATALOG.map((e) => e.key));
  for (const ov of overrides) {
    if (!knownKeys.has(ov.template_key)) {
      const preview = renderEmailTemplate(ov.template_key, sampleData, branding, ov);
      items.unshift({
        key: ov.template_key,
        audience: 'custom',
        category: 'Custom Templates',
        title: ov.template_key,
        designKey: 'status_update_template',
        designLabel: 'Custom Template',
        prefCategory: 'marketing',
        mandatory: false,
        defaultTiming: 'On demand',
        subjectOverride: ov.subject_override || '',
        introOverride: ov.intro_override || '',
        previewSubject: preview.subject,
        previewHtml: preview.html
      });
    }
  }

  res.json({
    items,
    designs: Object.values(EMAIL_TEMPLATE_DESIGNS)
  });
});

router.post('/email-templates/custom', requireAuth, requireAdminScope('content_manager'), (req, res) => {
  const { key, subjectOverride = '', introOverride = '' } = req.body || {};
  const cleanKey = String(key || '').trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_');
  if (!cleanKey) return res.status(400).json({ error: 'Valid template key is required.' });
  db.prepare(`
    INSERT INTO email_template_overrides (template_key, subject_override, intro_override, updated_by, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(template_key) DO UPDATE SET subject_override = excluded.subject_override, intro_override = excluded.intro_override, updated_by = excluded.updated_by, updated_at = excluded.updated_at
  `).run(cleanKey, subjectOverride, introOverride, req.user.email, new Date().toISOString());
  logAudit(req.user, 'create_custom_email_template', 'email_template', cleanKey, `Saved custom template ${cleanKey}`);
  res.status(201).json({ ok: true, key: cleanKey });
});

router.put('/email-templates/:key', requireAuth, requireAdminScope('content_manager'), (req, res) => {
  const key = req.params.key;
  const { subjectOverride = '', introOverride = '' } = req.body || {};
  db.prepare(`
    INSERT INTO email_template_overrides (template_key, subject_override, intro_override, updated_by, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(template_key) DO UPDATE SET subject_override = excluded.subject_override, intro_override = excluded.intro_override, updated_by = excluded.updated_by, updated_at = excluded.updated_at
  `).run(key, subjectOverride, introOverride, req.user.email, new Date().toISOString());
  logAudit(req.user, 'update_email_template', 'email_template', key, `Updated template ${key}`);
  res.json({ ok: true });
});

router.get('/email-management', requireAuth, requireAdminScope('content_manager', 'support_admin', 'super_admin'), (req, res) => {
  const { status = '', audience = '', q = '' } = req.query || {};
  const where = [];
  const params = [];
  if (status) {
    where.push('status = ?');
    params.push(status);
  }
  if (audience) {
    where.push('audience = ?');
    params.push(audience);
  }
  if (q) {
    where.push('(LOWER(to_email) LIKE ? OR LOWER(template_key) LIKE ? OR LOWER(subject) LIKE ?)');
    const like = `%${String(q).trim().toLowerCase()}%`;
    params.push(like, like, like);
  }
  const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const logs = db.prepare(`
    SELECT id, to_email, to_name, template_key, subject, status, delivery_info, design_key, audience, resend_count, created_at
    FROM email_logs ${sqlWhere}
    ORDER BY created_at DESC LIMIT 120
  `).all(...params);

  const statsRow = db.prepare(`
    SELECT COUNT(*) AS total,
           SUM(CASE WHEN status = 'smtp_sent' THEN 1 ELSE 0 END) AS smtp_sent,
           SUM(CASE WHEN status = 'smtp_failed' THEN 1 ELSE 0 END) AS smtp_failed,
           SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) AS logged_only,
           COALESCE(SUM(resend_count), 0) AS total_resends
    FROM email_logs
  `).get();

  const userPrefsRows = db.prepare(`
    SELECT id, name, email, role, account_status, notification_prefs_json
    FROM users WHERE role IN ('client', 'consultant')
    ORDER BY id DESC LIMIT 50
  `).all().map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    accountStatus: u.account_status,
    preferences: getUserNotificationPrefs(u)
  }));

  res.json({
    branding: getEmailBranding(),
    triggers: getEmailTriggers(),
    schedule: getEmailScheduleConfig(),
    analytics: {
      total: statsRow?.total || 0,
      smtpSent: statsRow?.smtp_sent || 0,
      smtpFailed: statsRow?.smtp_failed || 0,
      loggedOnly: statsRow?.logged_only || 0,
      totalResends: statsRow?.total_resends || 0
    },
    userPreferences: userPrefsRows,
    logs
  });
});

router.put('/email-branding', requireAuth, requireAdminScope('content_manager', 'super_admin'), (req, res) => {
  const b = { ...getEmailBranding(), ...(req.body || {}) };
  db.prepare(`
    INSERT INTO platform_settings (setting_key, setting_value_json, updated_by, updated_at)
    VALUES ('email_branding', ?, ?, ?)
    ON CONFLICT(setting_key) DO UPDATE SET setting_value_json = excluded.setting_value_json, updated_by = excluded.updated_by, updated_at = excluded.updated_at
  `).run(JSON.stringify(b), req.user.email, new Date().toISOString());
  logAudit(req.user, 'update_email_branding', 'platform_setting', 'email_branding', 'Updated email branding colors/logo/footer');
  res.json({ ok: true, branding: b });
});

router.put('/email-triggers', requireAuth, requireAdminScope('content_manager', 'super_admin'), (req, res) => {
  const disabledKeys = Array.isArray(req.body?.disabledKeys) ? req.body.disabledKeys : [];
  const payload = { disabledKeys };
  db.prepare(`
    INSERT INTO platform_settings (setting_key, setting_value_json, updated_by, updated_at)
    VALUES ('email_triggers', ?, ?, ?)
    ON CONFLICT(setting_key) DO UPDATE SET setting_value_json = excluded.setting_value_json, updated_by = excluded.updated_by, updated_at = excluded.updated_at
  `).run(JSON.stringify(payload), req.user.email, new Date().toISOString());
  logAudit(req.user, 'update_email_triggers', 'platform_setting', 'email_triggers', `Disabled optional triggers: ${disabledKeys.length}`);
  res.json({ ok: true, triggers: payload });
});

router.put('/email-schedule', requireAuth, requireAdminScope('content_manager', 'super_admin'), (req, res) => {
  const next = { ...getEmailScheduleConfig(), ...(req.body || {}) };
  db.prepare(`
    INSERT INTO platform_settings (setting_key, setting_value_json, updated_by, updated_at)
    VALUES ('email_schedule', ?, ?, ?)
    ON CONFLICT(setting_key) DO UPDATE SET setting_value_json = excluded.setting_value_json, updated_by = excluded.updated_by, updated_at = excluded.updated_at
  `).run(JSON.stringify(next), req.user.email, new Date().toISOString());
  logAudit(req.user, 'update_email_schedule', 'platform_setting', 'email_schedule', 'Updated email reminder schedules');
  res.json({ ok: true, schedule: next });
});

router.post('/email-logs/:id/resend', requireAuth, requireAdminScope('content_manager', 'support_admin', 'super_admin'), async (req, res) => {
  const result = await resendEmailById(req.params.id);
  if (!result) return res.status(404).json({ error: 'Email log not found.' });
  logAudit(req.user, 'resend_email', 'email_log', req.params.id, `Resent email #${req.params.id} (${result.status})`);
  res.json(result);
});

router.post('/run-email-scheduler', requireAuth, requireAdminScope('content_manager', 'super_admin'), (req, res) => {
  const report = runScheduledEmailSweep(Boolean(req.body?.forceDigests));
  logAudit(req.user, 'run_email_scheduler', 'automation', 'email_sweep', 'Executed scheduled email reminder sweep');
  res.json({ ok: true, report });
});

router.get('/smtp-settings', requireAuth, requireAdminScope('content_manager', 'super_admin'), (_req, res) => {
  const cfg = getSmtpConfig(getSavedSmtpSettings);
  res.json({
    source: cfg.source,
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    user: cfg.user,
    from: cfg.from,
    passConfigured: Boolean(cfg.pass)
  });
});

router.put('/smtp-settings', requireAuth, requireAdminScope('content_manager', 'super_admin'), (req, res) => {
  const b = req.body || {};
  const existing = getSavedSmtpSettings();
  const nextPass = b.clearPass
    ? ''
    : (String(b.pass || '').trim() ? String(b.pass).trim() : String(existing.pass || ''));
  const nextCfg = {
    host: String(b.host || existing.host || 'smtp.gmail.com').trim(),
    port: Number(b.port || existing.port || 465),
    secure: b.secure !== undefined ? Boolean(b.secure) : Number(b.port || existing.port || 465) === 465,
    user: String(b.user ?? existing.user ?? '').trim(),
    pass: nextPass,
    from: String(b.from ?? existing.from ?? '').trim()
  };
  db.prepare(`
    INSERT INTO platform_settings (setting_key, setting_value_json, updated_by, updated_at)
    VALUES ('smtp_settings', ?, ?, ?)
    ON CONFLICT(setting_key) DO UPDATE SET setting_value_json = excluded.setting_value_json, updated_by = excluded.updated_by, updated_at = excluded.updated_at
  `).run(JSON.stringify(nextCfg), req.user.email, new Date().toISOString());
  logAudit(req.user, 'update_smtp_settings', 'platform_setting', 'smtp_settings', `Updated Gmail/SMTP sender (${nextCfg.user || 'cleared'})`);
  const effective = getSmtpConfig(getSavedSmtpSettings);
  res.json({
    ok: true,
    source: effective.source,
    host: effective.host,
    port: effective.port,
    secure: effective.secure,
    user: effective.user,
    from: effective.from,
    passConfigured: Boolean(effective.pass)
  });
});

router.post('/email-test', requireAuth, requireAdminScope('content_manager', 'super_admin'), async (req, res) => {
  const toEmail = String(req.body?.toEmail || req.user.email || '').trim();
  const templateKey = String(req.body?.templateKey || 'signin_congrats').trim();
  if (!toEmail) {
    return res.status(400).json({ error: 'Recipient email address is required.' });
  }
  const branding = getEmailBranding();
  const ov = db.prepare('SELECT subject_override, intro_override FROM email_template_overrides WHERE template_key = ?').get(templateKey);
  const { subject, html, designKey, audience } = renderEmailTemplate(templateKey, {
    name: req.user.name || 'Member',
    recipientName: req.user.name || 'Member',
    email: toEmail,
    role: req.user.role || 'client',
    projectTitle: 'Multi-Region FastAPI Migration',
    planName: 'Exclusive Partner Plan',
    amount: 149,
    currency: 'USD',
    loginAt: new Date().toLocaleString()
  }, branding, ov);
  const delivery = await sendOutboundEmail({
    toEmail,
    toName: req.user.name || 'Member',
    subject,
    html,
    getDbSettings: getSavedSmtpSettings,
    forceSend: true
  });
  const now = new Date().toISOString();
  const status = delivery.ok ? 'smtp_sent' : (delivery.skipped ? 'sent' : 'smtp_failed');
  const deliveryInfo = delivery.ok
    ? `Delivered via SMTP (${delivery.messageId || 'ok'})`
    : (delivery.skipped ? 'Logged locally (Gmail SMTP not configured)' : String(delivery.error || 'SMTP send failed'));
  db.prepare(`
    INSERT INTO email_logs (to_email, to_name, template_key, subject, html_body, status, delivery_info, design_key, audience, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(toEmail, req.user.name || '', templateKey, subject, html, status, deliveryInfo, designKey || '', audience || '', now);

  if (!delivery.ok) {
    return res.status(400).json({
      ok: false,
      error: delivery.skipped
        ? 'Gmail SMTP credentials are not configured yet. Save your Gmail address and 16-character App Password first.'
        : (delivery.error || 'Failed to send test email via SMTP.'),
      delivery
    });
  }
  res.json({ ok: true, delivery });
});

// --- 3.19, 22, 23, 26 Platform Settings (AI Config, Website, SEO, General) ---
router.get('/settings/:key', requireAuth, requireRole('admin'), (req, res) => {
  const row = db.prepare('SELECT * FROM platform_settings WHERE setting_key = ?').get(req.params.key);
  const aiLogs = req.params.key === 'ai_config'
    ? db.prepare('SELECT * FROM ai_usage_logs ORDER BY created_at DESC LIMIT 30').all()
    : [];
  res.json({
    value: row ? parseJson(row.setting_value_json, {}) : {},
    aiLogs
  });
});

router.put('/settings/:key', requireAuth, requireAdminScope('content_manager', 'super_admin'), (req, res) => {
  const key = req.params.key;
  if (key === 'general_settings' && req.user.adminRole !== 'super_admin') {
    return res.status(403).json({ error: 'Only Super Admin may modify general system settings.' });
  }
  db.prepare(`
    INSERT INTO platform_settings (setting_key, setting_value_json, updated_by, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(setting_key) DO UPDATE SET setting_value_json = excluded.setting_value_json, updated_by = excluded.updated_by, updated_at = excluded.updated_at
  `).run(key, JSON.stringify(req.body || {}), req.user.email, new Date().toISOString());
  logAudit(req.user, 'update_platform_setting', 'platform_setting', key, `Updated ${key}`);
  res.json({ ok: true });
});

// --- 3.20 Contact & Support Management ---
router.patch('/contacts/:id', requireAuth, requireAdminScope('support_admin'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM contact_submissions WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Enquiry not found.' });
  const b = req.body || {};
  db.prepare(`
    UPDATE contact_submissions
    SET status = ?, priority = ?, assigned_agent = ?, resolution_notes = ?
    WHERE id = ?
  `).run(
    b.status ?? existing.status,
    b.priority ?? existing.priority,
    b.assignedAgent ?? existing.assigned_agent,
    b.resolutionNotes ?? existing.resolution_notes,
    id
  );
  if (existing.email && (b.resolutionNotes || b.status)) {
    logEmail(existing.email, existing.name, 'support_template', {
      recipientName: existing.name,
      subject: `Support Ticket Update (#${id}): ${b.status ?? existing.status}`,
      intro: `Our support team updated your enquiry "${existing.inquiry_type}".`,
      status: b.status ?? existing.status,
      notes: b.resolutionNotes ?? existing.resolution_notes ?? 'In review by StackBridge Support'
    });
  }
  logAudit(req.user, 'update_support_ticket', 'contact_submission', id, `Status=${b.status ?? existing.status}`);
  res.json({ ok: true });
});

// --- Audit Logs & Admin Roles ---
router.get('/audit-logs', requireAuth, requireRole('admin'), (_req, res) => {
  const items = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100').all();
  res.json({ items });
});

router.get('/roles', requireAuth, requireAdminScope('super_admin'), (_req, res) => {
  const admins = db.prepare("SELECT id, name, email, admin_role, account_status, created_at FROM users WHERE role = 'admin' ORDER BY created_at ASC").all();
  res.json({ roles: ADMIN_ROLES, admins });
});

module.exports = router;
