const express = require('express');
const {
  db,
  parseJson,
  logEmail,
  sendAdminEmail,
  createNotification,
  isWithin30DayShowcase
} = require('./db');
const {
  TIERS,
  MEMBERSHIP_PLANS,
  HOMEPAGE_FEATURED_ADDON_USD,
  getUnlockedMaxTier
} = require('./constants');
const { requireAuth, requireRole } = require('./auth');

const router = express.Router();

function parseCsvOrArray(val, fallback = []) {
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  if (typeof val === 'string') return val.split(',').map((v) => v.trim()).filter(Boolean);
  return fallback;
}

function getProfileCompletion(cRow) {
  const checks = [
    Boolean(cRow.headline),
    Boolean(cRow.bio || cRow.experience),
    parseJson(cRow.skills, []).length > 0,
    Boolean(cRow.location_city || cRow.location_country),
    Boolean(cRow.github_url),
    Boolean(cRow.linkedin_url),
    Boolean(cRow.hourly_min && cRow.hourly_max),
    Boolean(cRow.documentation_standards)
  ];
  const passed = checks.filter(Boolean).length;
  return Math.round((passed / checks.length) * 100);
}

// --- 2. Expert Overview Dashboard ---
router.get('/expert/overview', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT * FROM consultants WHERE user_id = ?').get(req.user.id);
  if (!cRow) return res.status(404).json({ error: 'Expert profile not found.' });

  const activeProjects = db
    .prepare("SELECT COUNT(*) AS cnt FROM engagements WHERE consultant_id = ? AND work_status != 'Completed'")
    .get(cRow.id)?.cnt || 0;

  const newLeadsCount = db
    .prepare("SELECT COUNT(*) AS cnt FROM leads WHERE status IN ('open', 'matched', 'Published', 'Receiving proposals')")
    .get()?.cnt || 0;

  const purchasedLeadsCount = db
    .prepare('SELECT COUNT(*) AS cnt FROM lead_matches WHERE consultant_id = ? AND unlocked = 1')
    .get(cRow.id)?.cnt || 0;

  const submittedProposalsCount = db
    .prepare("SELECT COUNT(*) AS cnt FROM proposals WHERE consultant_id = ? AND status != 'withdrawn'")
    .get(cRow.id)?.cnt || 0;

  const acceptedProposalsCount = db
    .prepare("SELECT COUNT(*) AS cnt FROM proposals WHERE consultant_id = ? AND status = 'accepted'")
    .get(cRow.id)?.cnt || 0;

  const upcomingConsultationsCount = db
    .prepare("SELECT COUNT(*) AS cnt FROM bookings WHERE consultant_id = ? AND status = 'confirmed'")
    .get(cRow.id)?.cnt || 0;

  const totalEarnings = db
    .prepare("SELECT COALESCE(SUM(fee_amount), 0) AS total FROM bookings WHERE consultant_id = ? AND status IN ('confirmed', 'completed')")
    .get(cRow.id)?.total || 0;

  const recentEnquiries = db
    .prepare(`
      SELECT lm.id AS match_id, lm.lead_status, lm.unlocked, lm.created_at,
             l.id AS lead_id, l.title, l.sub_category, l.budget_min, l.budget_max, l.source
      FROM lead_matches lm
      JOIN leads l ON l.id = lm.lead_id
      WHERE lm.consultant_id = ?
      ORDER BY lm.created_at DESC
      LIMIT 5
    `)
    .all(cRow.id);

  const upcomingMeetings = db
    .prepare(`
      SELECT * FROM bookings
      WHERE consultant_id = ? AND status = 'confirmed'
      ORDER BY booking_date ASC, start_time ASC
      LIMIT 5
    `)
    .all(cRow.id);

  const latestProjects = db
    .prepare(`
      SELECT id, title, description, sub_category, skills, budget_min, budget_max, project_type, status, created_at
      FROM leads
      WHERE status IN ('open', 'Published', 'Receiving proposals', 'matched')
      ORDER BY created_at DESC
      LIMIT 5
    `)
    .all()
    .map((l) => ({ ...l, skills: parseJson(l.skills, []) }));

  const notifications = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 6')
    .all(req.user.id);

  let membershipReminder = null;
  if (cRow.subscription_expires_at) {
    const daysLeft = Math.ceil((new Date(cRow.subscription_expires_at).getTime() - Date.now()) / 86400000);
    if (daysLeft <= 10) {
      membershipReminder = daysLeft <= 0
        ? 'Your paid membership has expired. Renew to restore paid benefits.'
        : `Your ${TIERS[cRow.tier]?.name || 'Membership'} renews in ${daysLeft} day(s).`;
    }
  }

  res.json({
    stats: {
      completedProjects: cRow.completed_projects || 0,
      activeProjects,
      newLeadsCount,
      purchasedLeadsCount,
      submittedProposalsCount,
      acceptedProposalsCount,
      upcomingConsultationsCount,
      totalEarnings,
      avgRating: cRow.avg_rating || 0,
      reviewCount: cRow.review_count || 0,
      profileViews: cRow.profile_views || 24,
      profileCompletionPercent: getProfileCompletion(cRow)
    },
    recentEnquiries,
    upcomingMeetings,
    latestProjects,
    membershipReminder,
    notifications
  });
});

// --- 3. My Professional Profile ---
router.get('/expert/profile', requireAuth, requireRole('consultant'), (req, res) => {
  const row = db
    .prepare('SELECT c.*, u.name, u.email, u.email_preferences FROM consultants c JOIN users u ON u.id = c.user_id WHERE c.user_id = ?')
    .get(req.user.id);
  if (!row) return res.status(404).json({ error: 'Profile not found.' });

  res.json({
    profile: {
      id: row.id,
      slug: row.slug,
      name: row.name,
      email: row.email,
      profilePhoto: row.profile_photo,
      headline: row.headline,
      roleType: row.role_type,
      bio: row.bio,
      experience: row.experience,
      documentationStandards: row.documentation_standards,
      locationCountry: row.location_country,
      locationState: row.location_state,
      locationCity: row.location_city,
      contactPhone: row.contact_phone,
      timezone: row.timezone,
      languagesSpoken: parseJson(row.languages_spoken, ['English']),
      mainCategory: row.main_category,
      subCategories: parseJson(row.sub_categories, []),
      subSubCategories: parseJson(row.sub_sub_categories, []),
      skills: parseJson(row.skills, []),
      programmingLanguages: parseJson(row.programming_languages, []),
      frameworksTools: parseJson(row.frameworks_tools, []),
      yearsExperience: row.years_experience,
      industryExperience: row.industry_experience,
      previousCompanies: row.previous_companies,
      educationCertifications: row.education_certifications,
      githubUrl: row.github_url,
      linkedinUrl: row.linkedin_url,
      portfolioWebsite: row.portfolio_website,
      otherLinks: row.other_links,
      hourlyMin: row.hourly_min,
      hourlyMax: row.hourly_max,
      consultationFee: row.consultation_fee,
      projectPricing: row.project_pricing,
      pricingCurrency: row.pricing_currency,
      profileVisibility: row.profile_visibility,
      verificationStatus: row.verification_status,
      profileVerified: Boolean(row.profile_verified),
      weeklySchedule: parseJson(row.weekly_schedule, {}),
      emailPreferences: parseJson(row.email_preferences, { marketing: true, leadAlerts: true, bookingReminders: true })
    }
  });
});

router.put('/expert/profile', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT * FROM consultants WHERE user_id = ?').get(req.user.id);
  if (!cRow) return res.status(404).json({ error: 'Profile not found.' });

  const b = req.body || {};
  if (b.name) {
    db.prepare('UPDATE users SET name = ?, country = ?, timezone = ? WHERE id = ?').run(
      String(b.name).trim(),
      b.locationCountry ?? req.user.country,
      b.timezone ?? req.user.timezone,
      req.user.id
    );
  }

  const githubUrl = b.githubUrl !== undefined ? String(b.githubUrl).trim() : cRow.github_url;
  const linkedinUrl = b.linkedinUrl !== undefined ? String(b.linkedinUrl).trim() : cRow.linkedin_url;
  const verified = githubUrl && linkedinUrl ? 1 : 0;
  const nextVerificationStatus = b.submitForVerification
    ? (verified ? 'submitted' : 'pending')
    : (b.verificationStatus ?? cRow.verification_status);

  db.prepare(`
    UPDATE consultants
    SET profile_photo = ?,
        headline = ?,
        role_type = ?,
        bio = ?,
        experience = ?,
        documentation_standards = ?,
        location_country = ?,
        location_state = ?,
        location_city = ?,
        contact_phone = ?,
        timezone = ?,
        languages_spoken = ?,
        sub_categories = ?,
        sub_sub_categories = ?,
        skills = ?,
        programming_languages = ?,
        frameworks_tools = ?,
        years_experience = ?,
        industry_experience = ?,
        previous_companies = ?,
        education_certifications = ?,
        github_url = ?,
        linkedin_url = ?,
        portfolio_website = ?,
        other_links = ?,
        hourly_min = ?,
        hourly_max = ?,
        consultation_fee = ?,
        project_pricing = ?,
        pricing_currency = ?,
        profile_visibility = ?,
        verification_status = ?,
        profile_verified = ?
    WHERE id = ?
  `).run(
    b.profilePhoto ?? cRow.profile_photo,
    b.headline ?? cRow.headline,
    b.roleType ?? cRow.role_type,
    b.bio ?? cRow.bio,
    b.experience ?? cRow.experience,
    b.documentationStandards ?? cRow.documentation_standards,
    b.locationCountry ?? cRow.location_country,
    b.locationState ?? cRow.location_state,
    b.locationCity ?? cRow.location_city,
    b.contactPhone ?? cRow.contact_phone,
    b.timezone ?? cRow.timezone,
    JSON.stringify(parseCsvOrArray(b.languagesSpoken, parseJson(cRow.languages_spoken, ['English']))),
    JSON.stringify(parseCsvOrArray(b.subCategories, parseJson(cRow.sub_categories, []))),
    JSON.stringify(parseCsvOrArray(b.subSubCategories, parseJson(cRow.sub_sub_categories, []))),
    JSON.stringify(parseCsvOrArray(b.skills, parseJson(cRow.skills, []))),
    JSON.stringify(parseCsvOrArray(b.programmingLanguages, parseJson(cRow.programming_languages, []))),
    JSON.stringify(parseCsvOrArray(b.frameworksTools, parseJson(cRow.frameworks_tools, []))),
    Number(b.yearsExperience ?? cRow.years_experience),
    b.industryExperience ?? cRow.industry_experience,
    b.previousCompanies ?? cRow.previous_companies,
    b.educationCertifications ?? cRow.education_certifications,
    githubUrl,
    linkedinUrl,
    b.portfolioWebsite ?? cRow.portfolio_website,
    b.otherLinks ?? cRow.other_links,
    Number(b.hourlyMin ?? cRow.hourly_min),
    Number(b.hourlyMax ?? cRow.hourly_max),
    Number(b.consultationFee ?? cRow.consultation_fee),
    b.projectPricing ?? cRow.project_pricing,
    b.pricingCurrency ?? cRow.pricing_currency,
    b.profileVisibility ?? cRow.profile_visibility,
    nextVerificationStatus,
    verified,
    cRow.id
  );

  if (b.submitForVerification) {
    createNotification(
      req.user.id,
      'verification',
      'Profile verification submitted',
      verified
        ? 'Your GitHub & LinkedIn links were submitted for BusinessLabs verification.'
        : 'Please add both GitHub and LinkedIn URLs before submitting for verification.'
    );
    logEmail(req.user.email, req.user.name, 'expert_profile_submitted', {
      recipientName: req.user.name,
      email: req.user.email,
      notes: `GitHub: ${githubUrl || 'Not added'} · LinkedIn: ${linkedinUrl || 'Not added'}`
    });
    sendAdminEmail('admin_new_verification_request', {
      name: req.user.name,
      email: req.user.email,
      notes: `GitHub: ${githubUrl} | LinkedIn: ${linkedinUrl}`
    });
  } else {
    logEmail(req.user.email, req.user.name, 'expert_profile_updated', {
      recipientName: req.user.name,
      email: req.user.email
    });
  }

  res.json({ ok: true, profileVerified: Boolean(verified), verificationStatus: nextVerificationStatus });
});

// --- 4. Membership & Badges ---
router.get('/expert/membership', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT * FROM consultants WHERE user_id = ?').get(req.user.id);
  const completed = cRow.completed_projects || 0;
  const currentTier = TIERS[cRow.tier] || TIERS[1];
  const unlockedMaxTier = getUnlockedMaxTier(completed);
  const nextTier = TIERS[Math.min(4, cRow.tier + 1)];
  const paymentHistory = db
    .prepare("SELECT * FROM payments WHERE user_id = ? AND purpose IN ('membership_upgrade', 'homepage_featured') ORDER BY created_at DESC")
    .all(req.user.id);

  res.json({
    currentTier,
    tierNumber: cRow.tier,
    planCode: cRow.plan_code,
    completedProjects: completed,
    unlockedMaxTier,
    nextTierRequirement: cRow.tier < 4
      ? {
          tier: nextTier.tier,
          name: nextTier.name,
          minCompletedProjects: nextTier.minCompletedProjects,
          remainingProjects: Math.max(0, nextTier.minCompletedProjects - completed)
        }
      : null,
    subscriptionStatus: cRow.subscription_status,
    renewalDate: cRow.subscription_expires_at,
    tiers: Object.values(TIERS),
    plans: MEMBERSHIP_PLANS,
    paymentHistory
  });
});

// --- 5 & 6. Lead Marketplace & My Leads ---
router.get('/expert/leads', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT * FROM consultants WHERE user_id = ?').get(req.user.id);
  const tierMeta = TIERS[cRow.tier] || TIERS[1];

  const allLeads = db.prepare(`
    SELECT l.*, u.country AS client_country, u.location AS client_location
    FROM leads l
    LEFT JOIN users u ON u.id = l.client_user_id
    ORDER BY l.is_featured_post DESC, l.created_at DESC
  `).all();

  const myMatches = db.prepare('SELECT * FROM lead_matches WHERE consultant_id = ?').all(cRow.id);
  const matchMap = new Map(myMatches.map((m) => [m.lead_id, m]));

  const marketplace = [];
  const myLeads = [];

  for (const lead of allLeads) {
    const m = matchMap.get(lead.id);
    const unlocked = Boolean(m?.unlocked);
    const leadPriceUsd = lead.free_for_matched ? 0 : tierMeta.leadUnlockFeeUsd;
    const item = {
      id: lead.id,
      source: lead.source,
      title: lead.title,
      description: lead.description,
      subCategory: lead.sub_category,
      skills: parseJson(lead.skills, []),
      budgetMin: lead.budget_min,
      budgetMax: lead.budget_max,
      timeline: lead.completion_date ? `${lead.start_date || 'Immediate'} to ${lead.completion_date}` : (lead.target_date || 'Flexible'),
      preferredTimezone: lead.preferred_timezone,
      clientLocation: lead.client_location || lead.client_country || 'Remote',
      projectType: lead.project_type || 'Hourly',
      requiredExperience: lead.required_experience || '',
      freeForMatched: Boolean(lead.free_for_matched),
      leadPriceUsd,
      unlocked,
      saved: Boolean(m?.saved),
      leadStatus: m?.lead_status || (unlocked ? 'Purchased' : 'New'),
      followUpNotes: m?.follow_up_notes || '',
      feePaid: m?.fee_paid || 0,
      matchSource: m?.match_source || null,
      createdAt: lead.created_at,
      // Server-side contact gate: hide private contact info until unlocked/paid or Tier 4 / Get Matched
      contactName: unlocked ? lead.contact_name : `${lead.contact_name.slice(0, 1)}*** (Unlock to view)`,
      contactEmail: unlocked ? lead.contact_email : 'hidden@client-lead.locked',
      contactPhone: unlocked ? lead.contact_phone : '***-***-****',
      companyName: unlocked ? lead.company_name : 'Verified Client (Masked)'
    };

    marketplace.push(item);
    if (m) myLeads.push(item);
  }

  res.json({
    marketplace,
    myLeads,
    tierLeadFeeUsd: tierMeta.leadUnlockFeeUsd,
    directChatEnabled: tierMeta.directChatEnabled
  });
});

router.post('/expert/leads/:id/save', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT id FROM consultants WHERE user_id = ?').get(req.user.id);
  const leadId = Number(req.params.id);
  const { saved = true, leadStatus = 'Interested' } = req.body || {};
  const now = new Date().toISOString();

  const existing = db.prepare('SELECT * FROM lead_matches WHERE lead_id = ? AND consultant_id = ?').get(leadId, cRow.id);
  if (existing) {
    db.prepare('UPDATE lead_matches SET saved = ?, lead_status = ? WHERE id = ?').run(saved ? 1 : 0, leadStatus, existing.id);
  } else {
    db.prepare(`
      INSERT INTO lead_matches (lead_id, consultant_id, match_source, unlocked, fee_paid, lead_status, saved, created_at)
      VALUES (?, ?, 'saved', 0, 0, ?, ?, ?)
    `).run(leadId, cRow.id, leadStatus, saved ? 1 : 0, now);
  }
  res.json({ ok: true });
});

router.patch('/expert/leads/:id/manage', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT id FROM consultants WHERE user_id = ?').get(req.user.id);
  const leadId = Number(req.params.id);
  const { leadStatus, followUpNotes } = req.body || {};

  const existing = db.prepare('SELECT * FROM lead_matches WHERE lead_id = ? AND consultant_id = ?').get(leadId, cRow.id);
  if (!existing) {
    db.prepare(`
      INSERT INTO lead_matches (lead_id, consultant_id, match_source, unlocked, fee_paid, lead_status, follow_up_notes, created_at)
      VALUES (?, ?, 'saved', 0, 0, ?, ?, ?)
    `).run(leadId, cRow.id, leadStatus || 'New', followUpNotes || '', new Date().toISOString());
  } else {
    db.prepare('UPDATE lead_matches SET lead_status = ?, follow_up_notes = ? WHERE id = ?').run(
      leadStatus ?? existing.lead_status,
      followUpNotes ?? existing.follow_up_notes,
      existing.id
    );
  }

  if (leadStatus) {
    const leadRow = db.prepare('SELECT title, contact_email, contact_name FROM leads WHERE id = ?').get(leadId);
    if (leadRow?.contact_email) {
      logEmail(leadRow.contact_email, leadRow.contact_name, 'owner_lead_status_update', {
        recipientName: leadRow.contact_name,
        projectTitle: leadRow.title,
        leadStatus,
        consultantName: req.user.name
      });
      if (leadStatus === 'Interested' || leadStatus === 'Contacted') {
        logEmail(leadRow.contact_email, leadRow.contact_name, 'owner_consultant_interested', {
          recipientName: leadRow.contact_name,
          projectTitle: leadRow.title,
          consultantName: req.user.name
        });
      }
    }
  }
  res.json({ ok: true });
});

// --- 7 & 8. Browse Projects & Proposals ---
router.get('/expert/projects-board', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT id FROM consultants WHERE user_id = ?').get(req.user.id);
  const { skill = '', category = '', minBudget = '', maxBudget = '', projectType = '' } = req.query;

  const rows = db.prepare(`
    SELECT l.*, u.name AS client_name, u.company AS client_company, u.location AS client_location
    FROM leads l
    LEFT JOIN users u ON u.id = l.client_user_id
    WHERE l.status NOT IN ('Draft', 'Cancelled', 'Completed')
    ORDER BY l.is_featured_post DESC, l.created_at DESC
  `).all();

  const myProps = db.prepare('SELECT lead_id, id, status FROM proposals WHERE consultant_id = ?').all(cRow.id);
  const propMap = new Map(myProps.map((p) => [p.lead_id, p]));

  const items = [];
  for (const r of rows) {
    const skills = parseJson(r.skills, []);
    if (category && r.sub_category.toLowerCase() !== String(category).toLowerCase()) continue;
    if (projectType && (r.project_type || 'Hourly').toLowerCase() !== String(projectType).toLowerCase()) continue;
    if (skill && !skills.some((s) => s.toLowerCase().includes(String(skill).toLowerCase()))) continue;
    if (minBudget && r.budget_max < Number(minBudget)) continue;
    if (maxBudget && r.budget_min > Number(maxBudget)) continue;

    const myProp = propMap.get(r.id);
    items.push({
      id: r.id,
      title: r.title,
      description: r.description,
      subCategory: r.sub_category,
      skills,
      budgetMin: r.budget_min,
      budgetMax: r.budget_max,
      startDate: r.start_date,
      completionDate: r.completion_date,
      requiredExperience: r.required_experience,
      projectType: r.project_type || 'Hourly',
      preferredTimezone: r.preferred_timezone,
      clientLocation: r.client_location || 'Remote',
      companyName: r.company_name || r.client_company || 'Confidential Client',
      status: r.status,
      createdAt: r.created_at,
      myProposalId: myProp?.id || null,
      myProposalStatus: myProp?.status || null
    });
  }

  res.json({ items });
});

router.get('/expert/proposals', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT id FROM consultants WHERE user_id = ?').get(req.user.id);
  const rows = db.prepare(`
    SELECT p.*, l.title AS project_title, l.company_name, u.name AS client_name
    FROM proposals p
    JOIN leads l ON l.id = p.lead_id
    LEFT JOIN users u ON u.id = l.client_user_id
    WHERE p.consultant_id = ?
    ORDER BY p.created_at DESC
  `).all(cRow.id);
  res.json({ items: rows });
});

router.post('/expert/proposals', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT id FROM consultants WHERE user_id = ?').get(req.user.id);
  const { leadId, pitch, proposedBudget = 110, estimatedTimeline = '4 weeks' } = req.body || {};
  if (!leadId || !pitch) {
    return res.status(400).json({ error: 'Project ID and proposal pitch are required.' });
  }
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(Number(leadId));
  if (!lead) return res.status(404).json({ error: 'Project not found.' });

  const now = new Date().toISOString();
  const existing = db.prepare('SELECT id FROM proposals WHERE lead_id = ? AND consultant_id = ?').get(lead.id, cRow.id);
  if (existing) {
    db.prepare('UPDATE proposals SET pitch = ?, proposed_budget = ?, estimated_timeline = ?, status = ? WHERE id = ?').run(
      pitch,
      Number(proposedBudget),
      estimatedTimeline,
      'pending',
      existing.id
    );
  } else {
    db.prepare(`
      INSERT INTO proposals (lead_id, consultant_id, pitch, proposed_budget, estimated_timeline, status, created_at)
      VALUES (?, ?, ?, ?, ?, 'pending', ?)
    `).run(lead.id, cRow.id, pitch, Number(proposedBudget), estimatedTimeline, now);
  }

  db.prepare(`
    INSERT INTO lead_matches (lead_id, consultant_id, match_source, unlocked, fee_paid, lead_status, created_at)
    VALUES (?, ?, 'proposal', 0, 0, 'Proposal submitted', ?)
    ON CONFLICT(lead_id, consultant_id) DO UPDATE SET lead_status = 'Proposal submitted'
  `).run(lead.id, cRow.id, now);

  if (lead.client_user_id) {
    createNotification(
      lead.client_user_id,
      'proposal',
      'New consultant proposal received',
      `${req.user.name} submitted a proposal ($${proposedBudget}/hr · ${estimatedTimeline}) for "${lead.title}".`
    );
  }
  if (lead.contact_email) {
    logEmail(lead.contact_email, lead.contact_name, 'owner_new_proposal', {
      recipientName: lead.contact_name,
      consultantName: req.user.name,
      projectTitle: lead.title,
      amount: proposedBudget,
      currency: 'USD',
      notes: `Timeline: ${estimatedTimeline}`
    });
  }
  logEmail(req.user.email, req.user.name, 'expert_proposal_submitted', {
    recipientName: req.user.name,
    projectTitle: lead.title,
    amount: proposedBudget,
    currency: 'USD'
  });

  res.status(201).json({ ok: true });
});

router.put('/expert/proposals/:id', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT id FROM consultants WHERE user_id = ?').get(req.user.id);
  const prop = db.prepare('SELECT * FROM proposals WHERE id = ? AND consultant_id = ?').get(Number(req.params.id), cRow.id);
  if (!prop) return res.status(404).json({ error: 'Proposal not found.' });
  const { pitch, proposedBudget, estimatedTimeline } = req.body || {};
  db.prepare('UPDATE proposals SET pitch = ?, proposed_budget = ?, estimated_timeline = ? WHERE id = ?').run(
    pitch ?? prop.pitch,
    Number(proposedBudget ?? prop.proposed_budget),
    estimatedTimeline ?? prop.estimated_timeline,
    prop.id
  );
  const lead = db.prepare('SELECT title, contact_email, contact_name FROM leads WHERE id = ?').get(prop.lead_id);
  if (lead?.contact_email) {
    logEmail(lead.contact_email, lead.contact_name, 'owner_proposal_updated', {
      recipientName: lead.contact_name,
      consultantName: req.user.name,
      projectTitle: lead.title,
      amount: Number(proposedBudget ?? prop.proposed_budget),
      currency: 'USD'
    });
  }
  res.json({ ok: true });
});

router.patch('/expert/proposals/:id/withdraw', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT id FROM consultants WHERE user_id = ?').get(req.user.id);
  const prop = db.prepare('SELECT * FROM proposals WHERE id = ? AND consultant_id = ?').get(Number(req.params.id), cRow.id);
  if (!prop) return res.status(404).json({ error: 'Proposal not found.' });
  db.prepare("UPDATE proposals SET status = 'withdrawn' WHERE id = ?").run(prop.id);
  res.json({ ok: true });
});

// --- 9 & 10. My Clients & My Projects (Engagements + Documentation + Completion) ---
router.get('/expert/clients', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT id FROM consultants WHERE user_id = ?').get(req.user.id);
  const rows = db.prepare(`
    SELECT e.*, u.name AS client_name, u.email AS client_email, u.company AS client_company, u.location AS client_location
    FROM engagements e
    JOIN users u ON u.id = e.client_user_id
    WHERE e.consultant_id = ?
    ORDER BY e.created_at DESC
  `).all(cRow.id);

  const items = rows.map((r) => {
    const consultationsCount = db
      .prepare('SELECT COUNT(*) AS cnt FROM bookings WHERE consultant_id = ? AND client_user_id = ?')
      .get(cRow.id, r.client_user_id)?.cnt || 0;
    const messageCount = db
      .prepare('SELECT COUNT(*) AS cnt FROM messages WHERE consultant_id = ? AND (sender_user_id = ? OR recipient_user_id = ?)')
      .get(cRow.id, r.client_user_id, r.client_user_id)?.cnt || 0;

    return {
      ...r,
      milestones: parseJson(r.milestones_json, []),
      tasks: parseJson(r.tasks_json, []),
      sharedFiles: parseJson(r.shared_files_json, []),
      consultationsCount,
      messageCount
    };
  });

  res.json({ items });
});

router.patch('/expert/engagements/:id', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT * FROM consultants WHERE user_id = ?').get(req.user.id);
  const eng = db.prepare('SELECT * FROM engagements WHERE id = ? AND consultant_id = ?').get(Number(req.params.id), cRow.id);
  if (!eng) return res.status(404).json({ error: 'Project engagement not found.' });

  const b = req.body || {};
  const nextStatus = b.workStatus ?? eng.work_status;

  db.prepare(`
    UPDATE engagements
    SET work_status = ?,
        start_date = ?,
        end_date = ?,
        progress_percent = ?,
        milestones_json = ?,
        tasks_json = ?,
        architecture_diagram_url = ?,
        tech_docs_notes = ?,
        handover_docs_notes = ?,
        deliverables_notes = ?,
        shared_files_json = ?
    WHERE id = ?
  `).run(
    nextStatus,
    b.startDate ?? eng.start_date,
    b.endDate ?? eng.end_date,
    Number(b.progressPercent ?? eng.progress_percent),
    JSON.stringify(b.milestones ?? parseJson(eng.milestones_json, [])),
    JSON.stringify(b.tasks ?? parseJson(eng.tasks_json, [])),
    b.architectureDiagramUrl ?? eng.architecture_diagram_url,
    b.techDocsNotes ?? eng.tech_docs_notes,
    b.handoverDocsNotes ?? eng.handover_docs_notes,
    b.deliverablesNotes ?? eng.deliverables_notes,
    JSON.stringify(b.sharedFiles ?? parseJson(eng.shared_files_json, [])),
    eng.id
  );

  if (nextStatus === 'Completed' && eng.work_status !== 'Completed') {
    const prevTierMax = getUnlockedMaxTier(cRow.completed_projects || 0);
    db.prepare('UPDATE consultants SET completed_projects = completed_projects + 1 WHERE id = ?').run(cRow.id);
    const updatedCount = (cRow.completed_projects || 0) + 1;
    const nextTierMax = getUnlockedMaxTier(updatedCount);
    if (eng.lead_id) {
      db.prepare("UPDATE leads SET status = 'Completed' WHERE id = ?").run(eng.lead_id);
    }
    createNotification(
      eng.client_user_id,
      'project_completed',
      'Project marked completed',
      `${req.user.name} marked "${eng.project_title}" completed with handoff documentation.`
    );
    logEmail(req.user.email, req.user.name, 'expert_project_completed', {
      recipientName: req.user.name,
      projectTitle: eng.project_title,
      completedProjects: updatedCount
    });
    if (nextTierMax > prevTierMax) {
      logEmail(req.user.email, req.user.name, 'expert_tier_eligibility_reached', {
        recipientName: req.user.name,
        unlockedTier: nextTierMax,
        completedProjects: updatedCount
      });
    }
    const clientRow = db.prepare('SELECT email, name FROM users WHERE id = ?').get(eng.client_user_id);
    if (clientRow) {
      logEmail(clientRow.email, clientRow.name, 'owner_project_completed', {
        recipientName: clientRow.name,
        projectTitle: eng.project_title,
        consultantName: req.user.name
      });
      logEmail(clientRow.email, clientRow.name, 'owner_submit_review', {
        recipientName: clientRow.name,
        projectTitle: eng.project_title,
        consultantName: req.user.name
      });
    }
  }

  res.json({ ok: true, workStatus: nextStatus });
});

// --- 12. Calendly-style Availability & Schedule ---
router.put('/expert/availability', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT * FROM consultants WHERE user_id = ?').get(req.user.id);
  const { timezone, weeklySchedule } = req.body || {};
  db.prepare('UPDATE consultants SET timezone = ?, weekly_schedule = ? WHERE id = ?').run(
    timezone || cRow.timezone,
    JSON.stringify(weeklySchedule || {}),
    cRow.id
  );
  res.json({ ok: true });
});

// --- 14. Portfolio & Case Studies ---
router.get('/expert/portfolios', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT id FROM consultants WHERE user_id = ?').get(req.user.id);
  const rows = db.prepare('SELECT * FROM portfolios WHERE consultant_id = ? ORDER BY created_at DESC').all(cRow.id);
  res.json({
    items: rows.map((p) => ({
      ...p,
      techStack: parseJson(p.tech_stack, []),
      screenshots: parseJson(p.screenshots, [])
    }))
  });
});

router.post('/expert/portfolios', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT id FROM consultants WHERE user_id = ?').get(req.user.id);
  const b = req.body || {};
  if (!b.title || !b.summary) {
    return res.status(400).json({ error: 'Project name and description are required.' });
  }
  const now = new Date().toISOString();
  const info = db.prepare(`
    INSERT INTO portfolios (
      consultant_id, title, client_type, tech_stack, summary, architecture_outcome,
      project_url, problem_statement, consultant_role, implementation_approach,
      screenshots, github_link, live_link, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    cRow.id,
    b.title,
    b.clientType || '',
    JSON.stringify(parseCsvOrArray(b.techStack, [])),
    b.summary,
    b.architectureOutcome || '',
    b.liveLink || b.projectUrl || '',
    b.problemStatement || '',
    b.consultantRole || 'Fractional CTO',
    b.implementationApproach || '',
    JSON.stringify(parseCsvOrArray(b.screenshots, [])),
    b.githubLink || '',
    b.liveLink || '',
    now
  );
  res.status(201).json({ id: info.lastInsertRowid });
});

// --- 15. Earnings & Payments ---
router.get('/expert/earnings', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT id FROM consultants WHERE user_id = ?').get(req.user.id);
  const bookings = db.prepare('SELECT * FROM bookings WHERE consultant_id = ? ORDER BY created_at DESC').all(cRow.id);
  const payments = db.prepare('SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  const refunds = db.prepare('SELECT * FROM refund_requests WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);

  const consultationIncome = bookings
    .filter((b) => b.status === 'completed' || b.status === 'confirmed')
    .reduce((sum, b) => sum + (b.fee_amount || 0), 0);
  const pendingPayments = bookings
    .filter((b) => b.status === 'confirmed')
    .reduce((sum, b) => sum + (b.fee_amount || 0), 0);
  const leadPurchases = payments.filter((p) => p.purpose.includes('lead'));
  const membershipPayments = payments.filter((p) => p.purpose.includes('membership') || p.purpose.includes('featured'));

  res.json({
    totalEarnings: consultationIncome,
    pendingPayments,
    consultationIncome,
    bookings,
    payments,
    leadPurchases,
    membershipPayments,
    refunds
  });
});

// --- 16. Reviews & Ratings + Reply ---
router.get('/expert/reviews', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT id, avg_rating, review_count FROM consultants WHERE user_id = ?').get(req.user.id);
  const rows = db.prepare('SELECT * FROM reviews WHERE consultant_id = ? ORDER BY created_at DESC').all(cRow.id);
  res.json({
    avgRating: cRow.avg_rating,
    reviewCount: cRow.review_count,
    items: rows
  });
});

router.post('/expert/reviews/:id/reply', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT id FROM consultants WHERE user_id = ?').get(req.user.id);
  const rev = db.prepare('SELECT * FROM reviews WHERE id = ? AND consultant_id = ?').get(Number(req.params.id), cRow.id);
  if (!rev) return res.status(404).json({ error: 'Review not found.' });
  const { reply } = req.body || {};
  if (!reply || !String(reply).trim()) {
    return res.status(400).json({ error: 'Reply text is required.' });
  }
  db.prepare("UPDATE reviews SET consultant_reply = ?, reply_status = 'pending_moderation', replied_at = ? WHERE id = ?").run(
    String(reply).trim(),
    new Date().toISOString(),
    rev.id
  );
  res.json({ ok: true, replyStatus: 'pending_moderation' });
});

// --- 17. Featured Listing ---
router.get('/expert/featured', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT * FROM consultants WHERE user_id = ?').get(req.user.id);
  const within30d = isWithin30DayShowcase(cRow.registered_at);
  const showcaseExpiresAt = new Date(new Date(cRow.registered_at).getTime() + 30 * 86400000).toISOString();
  const history = db
    .prepare("SELECT * FROM payments WHERE user_id = ? AND (purpose = 'homepage_featured' OR purpose = 'membership_upgrade') ORDER BY created_at DESC")
    .all(req.user.id);

  res.json({
    homepageFeatured: Boolean(cRow.homepage_featured),
    within30DayShowcase: within30d,
    initialShowcaseExpiresAt: showcaseExpiresAt,
    featuredAddonPriceUsd: HOMEPAGE_FEATURED_ADDON_USD,
    renewalDate: cRow.subscription_expires_at,
    history
  });
});

// --- 13. Expert Booking Reschedule ---
router.patch('/expert/bookings/:id/reschedule', requireAuth, requireRole('consultant'), (req, res) => {
  const cRow = db.prepare('SELECT * FROM consultants WHERE user_id = ?').get(req.user.id);
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ? AND consultant_id = ?').get(Number(req.params.id), cRow.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });

  const { bookingDate, startTime, endTime } = req.body || {};
  if (!bookingDate || !startTime) {
    return res.status(400).json({ error: 'bookingDate and startTime are required.' });
  }
  const finalEnd = endTime || booking.end_time;
  db.prepare("UPDATE bookings SET booking_date = ?, start_time = ?, end_time = ?, status = 'confirmed' WHERE id = ?").run(
    bookingDate,
    startTime,
    finalEnd,
    booking.id
  );
  logEmail(booking.client_email, booking.client_name, 'owner_booking_rescheduled', {
    recipientName: booking.client_name,
    clientName: booking.client_name,
    consultantName: req.user.name,
    bookingDate,
    startTime,
    endTime: finalEnd,
    timezone: cRow.timezone,
    topic: `${booking.topic} (Rescheduled by Consultant)`,
    feeAmount: booking.fee_amount,
    meetingLink: booking.meeting_link
  });
  logEmail(req.user.email, req.user.name, 'expert_booking_rescheduled', {
    recipientName: req.user.name,
    clientName: booking.client_name,
    consultantName: req.user.name,
    bookingDate,
    startTime,
    endTime: finalEnd,
    timezone: cRow.timezone,
    meetingLink: booking.meeting_link
  });
  if (booking.client_user_id) {
    createNotification(
      booking.client_user_id,
      'booking',
      'Consultation rescheduled',
      `${req.user.name} updated your consultation to ${bookingDate} at ${startTime}.`
    );
  }
  res.json({ ok: true });
});

// --- 18. Expert Settings ---
router.put('/expert/settings', requireAuth, requireRole('consultant'), (req, res) => {
  const { emailPreferences, profileVisibility, deactivateAccount } = req.body || {};
  if (emailPreferences) {
    db.prepare('UPDATE users SET email_preferences = ? WHERE id = ?').run(JSON.stringify(emailPreferences), req.user.id);
  }
  if (profileVisibility) {
    db.prepare('UPDATE consultants SET profile_visibility = ? WHERE user_id = ?').run(profileVisibility, req.user.id);
  }
  if (deactivateAccount === true) {
    db.prepare("UPDATE consultants SET account_status = 'inactive', profile_visibility = 'private' WHERE user_id = ?").run(req.user.id);
    db.prepare('UPDATE users SET account_active = 0 WHERE id = ?').run(req.user.id);
  }
  res.json({ ok: true });
});

module.exports = router;
