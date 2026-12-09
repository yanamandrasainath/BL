const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const {
  DEFAULT_EMAIL_BRANDING,
  getTemplateMeta,
  renderEmailTemplate
} = require('./emailTemplates');
const { sendOutboundEmail } = require('./mailer');

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'directory.sqlite');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('client', 'consultant', 'admin')),
    country TEXT NOT NULL DEFAULT 'US',
    timezone TEXT NOT NULL DEFAULT 'America/New_York',
    company TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS consultants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    slug TEXT UNIQUE NOT NULL,
    headline TEXT NOT NULL,
    role_type TEXT NOT NULL,
    bio TEXT NOT NULL,
    documentation_standards TEXT NOT NULL DEFAULT '',
    main_category TEXT NOT NULL DEFAULT 'Consultants',
    sub_categories TEXT NOT NULL DEFAULT '[]',
    sub_sub_categories TEXT NOT NULL DEFAULT '[]',
    skills TEXT NOT NULL DEFAULT '[]',
    languages_spoken TEXT NOT NULL DEFAULT '["English"]',
    location_city TEXT NOT NULL DEFAULT '',
    location_country TEXT NOT NULL DEFAULT 'US',
    timezone TEXT NOT NULL DEFAULT 'America/New_York',
    hourly_min INTEGER NOT NULL DEFAULT 80,
    hourly_max INTEGER NOT NULL DEFAULT 150,
    consultation_fee INTEGER NOT NULL DEFAULT 75,
    github_url TEXT NOT NULL DEFAULT '',
    linkedin_url TEXT NOT NULL DEFAULT '',
    profile_verified INTEGER NOT NULL DEFAULT 1,
    completed_projects INTEGER NOT NULL DEFAULT 0,
    tier INTEGER NOT NULL DEFAULT 1,
    plan_code TEXT NOT NULL DEFAULT 'tier1_standard',
    homepage_featured INTEGER NOT NULL DEFAULT 0,
    subscription_status TEXT NOT NULL DEFAULT 'active',
    account_status TEXT NOT NULL DEFAULT 'active',
    subscription_expires_at TEXT,
    last_renewal_reminder_at TEXT,
    registered_at TEXT NOT NULL,
    weekly_schedule TEXT NOT NULL,
    avg_rating REAL NOT NULL DEFAULT 0,
    review_count INTEGER NOT NULL DEFAULT 0,
    avatar_initials TEXT NOT NULL DEFAULT 'TC'
  );

  CREATE TABLE IF NOT EXISTS portfolios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    consultant_id INTEGER NOT NULL REFERENCES consultants(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    client_type TEXT NOT NULL DEFAULT '',
    tech_stack TEXT NOT NULL DEFAULT '[]',
    summary TEXT NOT NULL,
    architecture_outcome TEXT NOT NULL DEFAULT '',
    project_url TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    consultant_id INTEGER NOT NULL REFERENCES consultants(id) ON DELETE CASCADE,
    client_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    client_name TEXT NOT NULL,
    company_name TEXT NOT NULL DEFAULT '',
    rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    verified INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source TEXT NOT NULL DEFAULT 'project_post',
    client_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    main_category TEXT NOT NULL DEFAULT 'Consultants',
    sub_category TEXT NOT NULL DEFAULT 'Python',
    skills TEXT NOT NULL DEFAULT '[]',
    budget_min INTEGER NOT NULL DEFAULT 60,
    budget_max INTEGER NOT NULL DEFAULT 150,
    preferred_timezone TEXT NOT NULL DEFAULT 'America/New_York',
    target_date TEXT NOT NULL DEFAULT '',
    contact_name TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    contact_phone TEXT NOT NULL DEFAULT '',
    company_name TEXT NOT NULL DEFAULT '',
    is_featured_post INTEGER NOT NULL DEFAULT 0,
    free_for_matched INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'open',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS lead_matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    consultant_id INTEGER NOT NULL REFERENCES consultants(id) ON DELETE CASCADE,
    match_source TEXT NOT NULL DEFAULT 'unlocked',
    unlocked INTEGER NOT NULL DEFAULT 0,
    fee_paid REAL NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    UNIQUE(lead_id, consultant_id)
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    consultant_id INTEGER NOT NULL REFERENCES consultants(id) ON DELETE CASCADE,
    client_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    client_name TEXT NOT NULL,
    client_email TEXT NOT NULL,
    booking_date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    timezone TEXT NOT NULL,
    topic TEXT NOT NULL DEFAULT 'Architecture & Stack Review',
    fee_amount REAL NOT NULL DEFAULT 0,
    payment_id INTEGER,
    meeting_link TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'confirmed',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    thread_id TEXT NOT NULL,
    sender_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    consultant_id INTEGER REFERENCES consultants(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL,
    read_at TEXT
  );

  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    gateway TEXT NOT NULL CHECK(gateway IN ('stripe', 'razorpay')),
    country TEXT NOT NULL,
    currency TEXT NOT NULL,
    amount REAL NOT NULL,
    purpose TEXT NOT NULL,
    reference_id TEXT NOT NULL DEFAULT '',
    gateway_payment_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'succeeded',
    metadata TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS banners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slot_key TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL,
    cta_text TEXT NOT NULL,
    cta_url TEXT NOT NULL,
    sponsor_name TEXT NOT NULL,
    badge_label TEXT NOT NULL DEFAULT 'Sponsored Partner',
    active INTEGER NOT NULL DEFAULT 1,
    impressions INTEGER NOT NULL DEFAULT 0,
    clicks INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS case_studies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    summary TEXT NOT NULL,
    content TEXT NOT NULL,
    author_name TEXT NOT NULL,
    metrics TEXT NOT NULL DEFAULT '[]',
    published_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS case_study_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_study_id INTEGER NOT NULL REFERENCES case_studies(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    author_name TEXT NOT NULL,
    author_role TEXT NOT NULL,
    author_tier INTEGER NOT NULL DEFAULT 0,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS contact_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    company TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'client',
    inquiry_type TEXT NOT NULL,
    budget_range TEXT NOT NULL DEFAULT '',
    preferred_timezone TEXT NOT NULL DEFAULT '',
    urgency TEXT NOT NULL DEFAULT 'normal',
    reference_url TEXT NOT NULL DEFAULT '',
    source_channel TEXT NOT NULL DEFAULT 'web_form',
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS email_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    to_email TEXT NOT NULL,
    to_name TEXT NOT NULL DEFAULT '',
    template_key TEXT NOT NULL,
    subject TEXT NOT NULL,
    html_body TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'sent',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS proposals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    consultant_id INTEGER NOT NULL REFERENCES consultants(id) ON DELETE CASCADE,
    pitch TEXT NOT NULL,
    proposed_budget INTEGER NOT NULL DEFAULT 100,
    estimated_timeline TEXT NOT NULL DEFAULT '4 weeks',
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'shortlisted', 'accepted', 'rejected')),
    created_at TEXT NOT NULL,
    UNIQUE(lead_id, consultant_id)
  );

  CREATE TABLE IF NOT EXISTS engagements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    consultant_id INTEGER NOT NULL REFERENCES consultants(id) ON DELETE CASCADE,
    lead_id INTEGER REFERENCES leads(id) ON DELETE SET NULL,
    project_title TEXT NOT NULL,
    work_status TEXT NOT NULL DEFAULT 'Active' CHECK(work_status IN ('Active', 'In progress', 'Completed')),
    agreement_details TEXT NOT NULL DEFAULT '',
    deliverables_notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL DEFAULT 'info',
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS refund_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    payment_id INTEGER NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'submitted',
    created_at TEXT NOT NULL
  );
`);

function ensureColumn(table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

ensureColumn('users', 'project_description', "TEXT NOT NULL DEFAULT ''");
ensureColumn('users', 'company_logo', "TEXT NOT NULL DEFAULT ''");
ensureColumn('users', 'website', "TEXT NOT NULL DEFAULT ''");
ensureColumn('users', 'industry', "TEXT NOT NULL DEFAULT ''");
ensureColumn('users', 'company_size', "TEXT NOT NULL DEFAULT ''");
ensureColumn('users', 'location', "TEXT NOT NULL DEFAULT ''");
ensureColumn('users', 'phone', "TEXT NOT NULL DEFAULT ''");
ensureColumn('users', 'company_description', "TEXT NOT NULL DEFAULT ''");
ensureColumn('users', 'preferred_technologies', "TEXT NOT NULL DEFAULT ''");
ensureColumn('users', 'business_requirements', "TEXT NOT NULL DEFAULT ''");
ensureColumn('users', 'email_preferences', 'TEXT NOT NULL DEFAULT \'{"marketing":true,"leadAlerts":true,"bookingReminders":true}\'');
ensureColumn('users', 'account_active', 'INTEGER NOT NULL DEFAULT 1');

ensureColumn('consultants', 'experience', "TEXT NOT NULL DEFAULT ''");
ensureColumn('consultants', 'profile_photo', "TEXT NOT NULL DEFAULT ''");
ensureColumn('consultants', 'location_state', "TEXT NOT NULL DEFAULT ''");
ensureColumn('consultants', 'contact_phone', "TEXT NOT NULL DEFAULT ''");
ensureColumn('consultants', 'programming_languages', "TEXT NOT NULL DEFAULT '[]'");
ensureColumn('consultants', 'frameworks_tools', "TEXT NOT NULL DEFAULT '[]'");
ensureColumn('consultants', 'years_experience', 'INTEGER NOT NULL DEFAULT 5');
ensureColumn('consultants', 'industry_experience', "TEXT NOT NULL DEFAULT ''");
ensureColumn('consultants', 'previous_companies', "TEXT NOT NULL DEFAULT ''");
ensureColumn('consultants', 'education_certifications', "TEXT NOT NULL DEFAULT ''");
ensureColumn('consultants', 'portfolio_website', "TEXT NOT NULL DEFAULT ''");
ensureColumn('consultants', 'other_links', "TEXT NOT NULL DEFAULT ''");
ensureColumn('consultants', 'project_pricing', "TEXT NOT NULL DEFAULT ''");
ensureColumn('consultants', 'pricing_currency', "TEXT NOT NULL DEFAULT 'USD'");
ensureColumn('consultants', 'profile_visibility', "TEXT NOT NULL DEFAULT 'public'");
ensureColumn('consultants', 'verification_status', "TEXT NOT NULL DEFAULT 'pending'");
ensureColumn('consultants', 'profile_views', 'INTEGER NOT NULL DEFAULT 24');

ensureColumn('leads', 'start_date', "TEXT NOT NULL DEFAULT ''");
ensureColumn('leads', 'completion_date', "TEXT NOT NULL DEFAULT ''");
ensureColumn('leads', 'required_experience', "TEXT NOT NULL DEFAULT ''");
ensureColumn('leads', 'preferred_language', "TEXT NOT NULL DEFAULT 'English'");
ensureColumn('leads', 'project_type', "TEXT NOT NULL DEFAULT 'Hourly'");
ensureColumn('leads', 'attachment_name', "TEXT NOT NULL DEFAULT ''");
ensureColumn('leads', 'attachment_url', "TEXT NOT NULL DEFAULT ''");

ensureColumn('lead_matches', 'lead_status', "TEXT NOT NULL DEFAULT 'New'");
ensureColumn('lead_matches', 'saved', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('lead_matches', 'follow_up_notes', "TEXT NOT NULL DEFAULT ''");

ensureColumn('engagements', 'milestones_json', "TEXT NOT NULL DEFAULT '[]'");
ensureColumn('engagements', 'tasks_json', "TEXT NOT NULL DEFAULT '[]'");
ensureColumn('engagements', 'start_date', "TEXT NOT NULL DEFAULT ''");
ensureColumn('engagements', 'end_date', "TEXT NOT NULL DEFAULT ''");
ensureColumn('engagements', 'progress_percent', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('engagements', 'architecture_diagram_url', "TEXT NOT NULL DEFAULT ''");
ensureColumn('engagements', 'tech_docs_notes', "TEXT NOT NULL DEFAULT ''");
ensureColumn('engagements', 'handover_docs_notes', "TEXT NOT NULL DEFAULT ''");
ensureColumn('engagements', 'shared_files_json', "TEXT NOT NULL DEFAULT '[]'");

ensureColumn('portfolios', 'problem_statement', "TEXT NOT NULL DEFAULT ''");
ensureColumn('portfolios', 'consultant_role', "TEXT NOT NULL DEFAULT ''");
ensureColumn('portfolios', 'implementation_approach', "TEXT NOT NULL DEFAULT ''");
ensureColumn('portfolios', 'screenshots', "TEXT NOT NULL DEFAULT '[]'");
ensureColumn('portfolios', 'github_link', "TEXT NOT NULL DEFAULT ''");
ensureColumn('portfolios', 'live_link', "TEXT NOT NULL DEFAULT ''");
ensureColumn('portfolios', 'featured_by_admin', 'INTEGER NOT NULL DEFAULT 0');

ensureColumn('reviews', 'communication_rating', 'INTEGER NOT NULL DEFAULT 5');
ensureColumn('reviews', 'technical_rating', 'INTEGER NOT NULL DEFAULT 5');
ensureColumn('reviews', 'delivery_rating', 'INTEGER NOT NULL DEFAULT 5');
ensureColumn('reviews', 'consultant_reply', "TEXT NOT NULL DEFAULT ''");
ensureColumn('reviews', 'reply_status', "TEXT NOT NULL DEFAULT 'none'");
ensureColumn('reviews', 'replied_at', 'TEXT');

ensureColumn('messages', 'attachment_name', "TEXT NOT NULL DEFAULT ''");
ensureColumn('messages', 'attachment_url', "TEXT NOT NULL DEFAULT ''");
ensureColumn('email_logs', 'delivery_info', "TEXT NOT NULL DEFAULT ''");
ensureColumn('email_logs', 'design_key', "TEXT NOT NULL DEFAULT ''");
ensureColumn('email_logs', 'audience', "TEXT NOT NULL DEFAULT ''");
ensureColumn('email_logs', 'user_id', 'INTEGER');
ensureColumn('email_logs', 'resend_count', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('users', 'email_verified', 'INTEGER NOT NULL DEFAULT 1');
ensureColumn('users', 'email_verification_token', "TEXT NOT NULL DEFAULT ''");
ensureColumn('users', 'notification_prefs_json', "TEXT NOT NULL DEFAULT '{}'");
ensureColumn('users', 'last_login_ua', "TEXT NOT NULL DEFAULT ''");
ensureColumn('users', 'incomplete_reminder_sent', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('bookings', 'reminder_24h_sent', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('bookings', 'reminder_30m_sent', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('leads', 'deadline_reminder_sent', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('consultants', 'featured_expiry_reminded_at', 'TEXT');

// Admin governance tables
db.exec(`
  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    admin_email TEXT NOT NULL DEFAULT '',
    admin_role TEXT NOT NULL DEFAULT 'super_admin',
    action TEXT NOT NULL,
    target_type TEXT NOT NULL DEFAULT '',
    target_id TEXT NOT NULL DEFAULT '',
    details TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS platform_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    main_category TEXT NOT NULL DEFAULT 'Consultants',
    sub_category TEXT NOT NULL,
    skills_json TEXT NOT NULL DEFAULT '[]',
    sort_order INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS membership_plans_config (
    code TEXT PRIMARY KEY,
    tier INTEGER NOT NULL,
    variant TEXT NOT NULL,
    name TEXT NOT NULL,
    monthly_price_usd REAL NOT NULL,
    homepage_featured INTEGER NOT NULL DEFAULT 0,
    lead_unlock_fee_usd REAL NOT NULL DEFAULT 0,
    direct_chat_enabled INTEGER NOT NULL DEFAULT 0,
    min_completed_projects INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    benefits_json TEXT NOT NULL DEFAULT '[]'
  );

  CREATE TABLE IF NOT EXISTS message_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    thread_id TEXT NOT NULL,
    message_id INTEGER REFERENCES messages(id) ON DELETE SET NULL,
    reporter_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'investigating', 'resolved', 'dismissed')),
    resolution_notes TEXT NOT NULL DEFAULT '',
    resolved_by_admin_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS email_template_overrides (
    template_key TEXT PRIMARY KEY,
    subject_override TEXT NOT NULL DEFAULT '',
    intro_override TEXT NOT NULL DEFAULT '',
    updated_by TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS platform_settings (
    setting_key TEXT PRIMARY KEY,
    setting_value_json TEXT NOT NULL DEFAULT '{}',
    updated_by TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS ai_usage_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    query_text TEXT NOT NULL,
    matched_count INTEGER NOT NULL DEFAULT 0,
    escalated INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'ok',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS verification_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    consultant_id INTEGER NOT NULL REFERENCES consultants(id) ON DELETE CASCADE,
    decision TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    admin_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL
  );
`);

ensureColumn('users', 'admin_role', "TEXT NOT NULL DEFAULT 'super_admin'");
ensureColumn('users', 'account_status', "TEXT NOT NULL DEFAULT 'active'");
ensureColumn('users', 'messaging_suspended', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('users', 'company_verified', 'INTEGER NOT NULL DEFAULT 0');

ensureColumn('consultants', 'verification_notes', "TEXT NOT NULL DEFAULT ''");
ensureColumn('consultants', 'featured_order', 'INTEGER NOT NULL DEFAULT 100');
ensureColumn('consultants', 'featured_expires_at', 'TEXT');

ensureColumn('proposals', 'flagged', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('proposals', 'moderation_notes', "TEXT NOT NULL DEFAULT ''");

ensureColumn('reviews', 'moderation_status', "TEXT NOT NULL DEFAULT 'approved'");
ensureColumn('reviews', 'flag_reason', "TEXT NOT NULL DEFAULT ''");

ensureColumn('case_studies', 'status', "TEXT NOT NULL DEFAULT 'published'");
ensureColumn('case_studies', 'tags', "TEXT NOT NULL DEFAULT '[]'");
ensureColumn('case_studies', 'seo_title', "TEXT NOT NULL DEFAULT ''");
ensureColumn('case_studies', 'seo_description', "TEXT NOT NULL DEFAULT ''");
ensureColumn('case_studies', 'image_url', "TEXT NOT NULL DEFAULT ''");

ensureColumn('case_study_comments', 'status', "TEXT NOT NULL DEFAULT 'approved'");

ensureColumn('banners', 'image_url', "TEXT NOT NULL DEFAULT ''");
ensureColumn('banners', 'start_date', "TEXT NOT NULL DEFAULT ''");
ensureColumn('banners', 'end_date', "TEXT NOT NULL DEFAULT ''");

ensureColumn('contact_submissions', 'phone', "TEXT NOT NULL DEFAULT ''");
ensureColumn('contact_submissions', 'assigned_agent', "TEXT NOT NULL DEFAULT ''");
ensureColumn('contact_submissions', 'priority', "TEXT NOT NULL DEFAULT 'normal'");
ensureColumn('contact_submissions', 'related_ref', "TEXT NOT NULL DEFAULT ''");
ensureColumn('contact_submissions', 'resolution_notes', "TEXT NOT NULL DEFAULT ''");

// Ensure proposals status CHECK allows 'viewed' and 'withdrawn'
const propMeta = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='proposals'").get();
if (propMeta && propMeta.sql && !propMeta.sql.includes("'withdrawn'")) {
  db.exec(`
    PRAGMA foreign_keys = OFF;
    CREATE TABLE proposals_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      consultant_id INTEGER NOT NULL REFERENCES consultants(id) ON DELETE CASCADE,
      pitch TEXT NOT NULL,
      proposed_budget INTEGER NOT NULL DEFAULT 100,
      estimated_timeline TEXT NOT NULL DEFAULT '4 weeks',
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'viewed', 'shortlisted', 'accepted', 'rejected', 'withdrawn')),
      created_at TEXT NOT NULL,
      UNIQUE(lead_id, consultant_id)
    );
    INSERT INTO proposals_new (id, lead_id, consultant_id, pitch, proposed_budget, estimated_timeline, status, created_at)
      SELECT id, lead_id, consultant_id, pitch, proposed_budget, estimated_timeline, status, created_at FROM proposals;
    DROP TABLE proposals;
    ALTER TABLE proposals_new RENAME TO proposals;
    PRAGMA foreign_keys = ON;
  `);
}

function parseJson(str, fallback) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

const DEFAULT_NOTIFICATION_PREFS = {
  // Account & Security
  loginAlerts: true,
  passwordChanges: true,
  accountVerification: true,
  // Projects & Leads
  newProjectOpportunities: true,
  proposalUpdates: true,
  leadNotifications: true,
  projectUpdates: true,
  // Bookings & Messages
  bookingReminders: true,
  newMessages: true,
  consultationUpdates: true,
  // Marketing & Updates
  platformNews: false,
  productUpdates: false,
  promotionalEmails: false
};

const DEFAULT_EMAIL_SCHEDULE = {
  bookingReminderHoursBefore: 24,
  meetingReminderMinutesBefore: 30,
  membershipReminderDaysBefore: 7,
  membershipFinalWarningDaysBefore: 1,
  featuredReminderDaysBefore: 7,
  projectDeadlineDaysBefore: 3,
  incompleteProfileDaysAfter: 2,
  dailyAdminReportHourUtc: 8,
  weeklyRevenueReportDayUtc: 1
};

function getPlatformSetting(key, fallback = {}) {
  try {
    const row = db.prepare('SELECT setting_value_json FROM platform_settings WHERE setting_key = ?').get(key);
    return row ? parseJson(row.setting_value_json, fallback) : fallback;
  } catch {
    return fallback;
  }
}

function getSavedSmtpSettings() {
  return getPlatformSetting('smtp_settings', {});
}

function getEmailBranding() {
  return { ...DEFAULT_EMAIL_BRANDING, ...getPlatformSetting('email_branding', {}) };
}

function getEmailTriggers() {
  return getPlatformSetting('email_triggers', { disabledKeys: [] });
}

function getEmailScheduleConfig() {
  return { ...DEFAULT_EMAIL_SCHEDULE, ...getPlatformSetting('email_schedule', {}) };
}

function getUserNotificationPrefs(rawJsonOrUser) {
  let raw = rawJsonOrUser;
  if (rawJsonOrUser && typeof rawJsonOrUser === 'object' && 'notification_prefs_json' in rawJsonOrUser) {
    raw = rawJsonOrUser.notification_prefs_json;
  } else if (typeof rawJsonOrUser === 'number') {
    const row = db.prepare('SELECT notification_prefs_json FROM users WHERE id = ?').get(rawJsonOrUser);
    raw = row?.notification_prefs_json || '{}';
  }
  const parsed = typeof raw === 'string' ? parseJson(raw, {}) : (raw || {});
  return {
    ...DEFAULT_NOTIFICATION_PREFS,
    ...parsed,
    // Transactional security checks stay active
    passwordChanges: true,
    accountVerification: true
  };
}

function mapEventToUserPrefKey(templateKey, meta) {
  if (!meta) return null;
  if (templateKey.includes('login_alert')) return 'loginAlerts';
  if (templateKey.includes('proposal')) return 'proposalUpdates';
  if (templateKey.includes('new_project_posted') || templateKey.includes('new_lead_available')) return 'newProjectOpportunities';
  if (templateKey.includes('lead') || templateKey.includes('get_matched') || templateKey.includes('ai_recommendations') || templateKey.includes('consultant_match') || templateKey.includes('consultant_interested')) return 'leadNotifications';
  if (templateKey.includes('project')) return 'projectUpdates';
  if (templateKey.includes('reminder')) return 'bookingReminders';
  if (templateKey.includes('new_message')) return 'newMessages';
  if (templateKey.includes('booking') || templateKey.includes('consultation') || templateKey.includes('review')) return 'consultationUpdates';
  if (templateKey.includes('profile_incomplete') || templateKey.includes('benefits_updated')) return 'platformNews';
  return null;
}

function logEmail(toEmail, toName, templateKey, data = {}, options = {}) {
  const cleanEmail = String(toEmail || '').trim().toLowerCase();
  if (!cleanEmail) return null;

  const meta = getTemplateMeta(templateKey, data.role);
  const triggers = getEmailTriggers();
  const disabledSet = new Set(Array.isArray(triggers.disabledKeys) ? triggers.disabledKeys : []);

  // Respect admin optional trigger toggles (mandatory security/transactional events always fire)
  if (!options.bypassChecks && meta && !meta.mandatory && disabledSet.has(meta.key)) {
    return { skippedByTrigger: true, template_key: templateKey, to_email: cleanEmail };
  }

  let recipientUser = null;
  try {
    recipientUser = db.prepare('SELECT id, role, notification_prefs_json FROM users WHERE email = ?').get(cleanEmail);
  } catch {
    recipientUser = null;
  }

  // Respect user optional email preferences
  if (!options.bypassChecks && recipientUser && meta && !meta.mandatory) {
    const prefs = getUserNotificationPrefs(recipientUser);
    const prefKey = mapEventToUserPrefKey(meta.key, meta);
    if (prefKey && prefs[prefKey] === false) {
      return { skippedByPreference: true, template_key: templateKey, to_email: cleanEmail };
    }
  }

  let override = null;
  try {
    override = db.prepare('SELECT subject_override, intro_override FROM email_template_overrides WHERE template_key = ?')
      .get(meta?.key || templateKey);
  } catch {
    override = null;
  }

  const branding = getEmailBranding();
  const rendered = renderEmailTemplate(templateKey, data, branding, override);
  const { subject, html, designKey, audience } = rendered;
  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO email_logs (to_email, to_name, template_key, subject, html_body, status, delivery_info, design_key, audience, user_id, resend_count, created_at)
    VALUES (?, ?, ?, ?, ?, 'sent', 'queued', ?, ?, ?, 0, ?)
  `);
  const info = stmt.run(
    cleanEmail,
    toName || '',
    meta?.key || templateKey,
    subject,
    html,
    designKey || meta?.designKey || '',
    audience || meta?.audience || '',
    recipientUser?.id || null,
    now
  );
  const logId = info.lastInsertRowid;

  // Dispatch real SMTP email asynchronously when Gmail/SMTP credentials are configured
  sendOutboundEmail({
    toEmail: cleanEmail,
    toName: toName || '',
    subject,
    html,
    getDbSettings: getSavedSmtpSettings
  }).then((res) => {
    try {
      if (res.ok) {
        db.prepare("UPDATE email_logs SET status = 'smtp_sent', delivery_info = ? WHERE id = ?")
          .run(`Delivered via SMTP (${res.messageId || 'ok'})`, logId);
      } else if (res.skipped) {
        const msg = res.reason === 'test_mode'
          ? 'Skipped real SMTP during automated test run'
          : 'Logged locally (configure Gmail SMTP in .env or /admin to send to inbox)';
        db.prepare('UPDATE email_logs SET delivery_info = ? WHERE id = ?').run(msg, logId);
      } else {
        db.prepare("UPDATE email_logs SET status = 'smtp_failed', delivery_info = ? WHERE id = ?")
          .run(String(res.error || 'SMTP delivery failed').slice(0, 240), logId);
      }
    } catch {
      // Ignore post-response status update errors
    }
  });

  return {
    id: logId,
    to_email: cleanEmail,
    to_name: toName || '',
    template_key: meta?.key || templateKey,
    design_key: designKey || '',
    audience: audience || '',
    subject,
    created_at: now
  };
}

function sendAdminEmail(templateKey, data = {}) {
  try {
    const admins = db.prepare(`
      SELECT id, email, name FROM users
      WHERE role = 'admin' AND account_status = 'active'
      ORDER BY CASE WHEN admin_role = 'super_admin' THEN 0 ELSE 1 END, id ASC
      LIMIT 3
    `).all();
    return admins.map((a) => logEmail(a.email, a.name, templateKey, { ...data, role: 'admin', recipientName: a.name }));
  } catch {
    return [];
  }
}

async function resendEmailById(logId) {
  const row = db.prepare('SELECT * FROM email_logs WHERE id = ?').get(Number(logId));
  if (!row) return null;
  const delivery = await sendOutboundEmail({
    toEmail: row.to_email,
    toName: row.to_name,
    subject: row.subject,
    html: row.html_body,
    getDbSettings: getSavedSmtpSettings,
    forceSend: true
  });
  const nextStatus = delivery.ok ? 'smtp_sent' : (delivery.skipped ? row.status : 'smtp_failed');
  const nextInfo = delivery.ok
    ? `Resent via SMTP (${delivery.messageId || 'ok'})`
    : (delivery.skipped ? 'Logged resend (Gmail SMTP not configured)' : String(delivery.error || 'Resend failed').slice(0, 240));
  db.prepare('UPDATE email_logs SET status = ?, delivery_info = ?, resend_count = COALESCE(resend_count, 0) + 1 WHERE id = ?')
    .run(nextStatus, nextInfo, row.id);
  return { id: row.id, ok: delivery.ok, skipped: delivery.skipped, error: delivery.error, status: nextStatus, deliveryInfo: nextInfo };
}

const WEEKDAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function parseMinutes(hhmm) {
  const [h, m] = String(hhmm || '09:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatMinutes(total) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Generates open booking slots for a consultant on YYYY-MM-DD,
 * excluding any confirmed bookings already in the database.
 */
function getAvailableSlotsForDate(consultant, dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return [];
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const dayKey = WEEKDAY_KEYS[utcDate.getUTCDay()];
  const schedule = typeof consultant.weekly_schedule === 'string'
    ? parseJson(consultant.weekly_schedule, {})
    : (consultant.weekly_schedule || {});

  const unavailable = new Set([
    ...(Array.isArray(schedule.unavailableDates) ? schedule.unavailableDates : []),
    ...(Array.isArray(schedule.holidays) ? schedule.holidays : [])
  ]);
  if (unavailable.has(dateStr)) return [];

  const dayCfg = schedule[dayKey];
  if (!dayCfg || !dayCfg.enabled) return [];

  const slotMinutes = Number(schedule.slotMinutes) || 45;
  const bufferMinutes = Math.max(0, Number(schedule.bufferMinutes) || 0);
  const maxPerDay = Number(schedule.maxBookingsPerDay) || 0;
  const startMin = parseMinutes(dayCfg.start || '09:00');
  const endMin = parseMinutes(dayCfg.end || '17:00');
  const breaks = Array.isArray(schedule.breaks) ? schedule.breaks : [];

  const bookedRows = db.prepare(`
    SELECT start_time, end_time FROM bookings
    WHERE consultant_id = ? AND booking_date = ? AND status != 'cancelled'
  `).all(consultant.id, dateStr);
  if (maxPerDay > 0 && bookedRows.length >= maxPerDay) return [];
  const bookedStarts = new Set(bookedRows.map((b) => b.start_time));

  const step = slotMinutes + bufferMinutes;
  const slots = [];
  for (let t = startMin; t + slotMinutes <= endMin; t += step) {
    const startTime = formatMinutes(t);
    const endTime = formatMinutes(t + slotMinutes);
    const overlapsBreak = breaks.some((br) => {
      const bStart = parseMinutes(br.start);
      const bEnd = parseMinutes(br.end);
      return t < bEnd && t + slotMinutes > bStart;
    });
    if (!overlapsBreak && !bookedStarts.has(startTime)) {
      slots.push({ startTime, endTime, timezone: consultant.timezone });
    }
  }
  return slots;
}

function recalculateConsultantRating(consultantId) {
  const row = db.prepare(`
    SELECT COUNT(*) AS cnt, COALESCE(AVG(rating), 0) AS avg_rating
    FROM reviews WHERE consultant_id = ?
  `).get(consultantId);
  db.prepare(`
    UPDATE consultants SET avg_rating = ?, review_count = ? WHERE id = ?
  `).run(Number((row.avg_rating || 0).toFixed(2)), row.cnt || 0, consultantId);
}

function isWithin30DayShowcase(registeredAtIso) {
  const regMs = new Date(registeredAtIso).getTime();
  if (Number.isNaN(regMs)) return false;
  const ageDays = (Date.now() - regMs) / (1000 * 60 * 60 * 24);
  return ageDays <= 30;
}

function createNotification(userId, type, title, body) {
  if (!userId) return null;
  const now = new Date().toISOString();
  const info = db.prepare(`
    INSERT INTO notifications (user_id, type, title, body, is_read, created_at)
    VALUES (?, ?, ?, ?, 0, ?)
  `).run(userId, type || 'info', title, body, now);
  return { id: info.lastInsertRowid, userId, type, title, body, is_read: 0, created_at: now };
}

function logAudit(adminUser, action, targetType = '', targetId = '', details = '') {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO audit_logs (admin_user_id, admin_email, admin_role, action, target_type, target_id, details, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    adminUser?.id || null,
    adminUser?.email || 'system',
    adminUser?.adminRole || adminUser?.admin_role || 'super_admin',
    action,
    targetType,
    String(targetId || ''),
    typeof details === 'string' ? details : JSON.stringify(details),
    now
  );
}

module.exports = {
  db,
  parseJson,
  logEmail,
  sendAdminEmail,
  resendEmailById,
  logAudit,
  createNotification,
  getAvailableSlotsForDate,
  recalculateConsultantRating,
  isWithin30DayShowcase,
  getSavedSmtpSettings,
  getEmailBranding,
  getEmailTriggers,
  getEmailScheduleConfig,
  DEFAULT_NOTIFICATION_PREFS,
  getUserNotificationPrefs
};
