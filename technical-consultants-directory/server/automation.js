const { db, logEmail, sendAdminEmail, getEmailScheduleConfig } = require('./db');
const { getPlanByCode } = require('./constants');

/**
 * Automated Renewal Reminders (#10) & Automated Downgrade (#11):
 * - Sends monthly renewal reminder emails when paid subscription expires within configured days.
 * - Sends 1-day final warning before expiry.
 * - Automatically downgrades expired/unpaid subscriptions to Tier 1 Free Plan
 *   WITHOUT deactivating the consultant account, and alerts Admin.
 */
function runRenewalAndDowngradeCycle() {
  const now = new Date();
  const nowIso = now.toISOString();
  const cfg = getEmailScheduleConfig();
  const sevenDaysMs = (Number(cfg.membershipReminderDaysBefore) || 7) * 86400 * 1000;
  const oneDayMs = (Number(cfg.membershipFinalWarningDaysBefore) || 1) * 86400 * 1000;
  const sevenDaysFromNowIso = new Date(now.getTime() + sevenDaysMs).toISOString();
  const twentyDaysAgoMs = now.getTime() - 20 * 86400 * 1000;

  const remindersSent = [];
  const downgradedAccounts = [];

  // 1. Automated Downgrade for expired paid or featured subscriptions
  const expiredRows = db.prepare(`
    SELECT c.*, u.email, u.name
    FROM consultants c
    JOIN users u ON u.id = c.user_id
    WHERE (c.tier > 1 OR c.homepage_featured = 1)
      AND c.subscription_expires_at IS NOT NULL
      AND c.subscription_expires_at < ?
      AND c.subscription_status != 'downgraded'
  `).all(nowIso);

  const downgradeStmt = db.prepare(`
    UPDATE consultants
    SET tier = 1,
        plan_code = 'tier1_standard',
        homepage_featured = 0,
        subscription_status = 'downgraded',
        account_status = 'active',
        subscription_expires_at = NULL
    WHERE id = ?
  `);

  for (const row of expiredRows) {
    const prevPlan = getPlanByCode(row.plan_code);
    const wasFeatured = Boolean(row.homepage_featured);
    downgradeStmt.run(row.id);

    const emailLog = logEmail(row.email, row.name, 'automated_downgrade', {
      name: row.name,
      previousPlanName: prevPlan.name,
      completedProjects: row.completed_projects
    });
    if (wasFeatured) {
      logEmail(row.email, row.name, 'expert_featured_expired', {
        recipientName: row.name
      });
    }
    sendAdminEmail('admin_failed_membership_renewal', {
      name: row.name,
      email: row.email,
      planName: prevPlan.name
    });

    downgradedAccounts.push({
      consultantId: row.id,
      name: row.name,
      email: row.email,
      previousPlan: prevPlan.name,
      newPlan: 'Standard Member — Base (Free)',
      accountStatus: 'active',
      emailId: emailLog?.id
    });
  }

  // 2. Automated Monthly Renewal Reminder (7 days before & 1 day final warning)
  const expiringRows = db.prepare(`
    SELECT c.*, u.email, u.name
    FROM consultants c
    JOIN users u ON u.id = c.user_id
    WHERE (c.tier > 1 OR c.homepage_featured = 1)
      AND c.subscription_expires_at IS NOT NULL
      AND c.subscription_expires_at >= ?
      AND c.subscription_expires_at <= ?
      AND c.subscription_status = 'active'
  `).all(nowIso, sevenDaysFromNowIso);

  const markRemindedStmt = db.prepare(`
    UPDATE consultants SET last_renewal_reminder_at = ? WHERE id = ?
  `);

  for (const row of expiringRows) {
    const msLeft = new Date(row.subscription_expires_at).getTime() - now.getTime();
    const lastRemindedMs = row.last_renewal_reminder_at
      ? new Date(row.last_renewal_reminder_at).getTime()
      : 0;
    if (lastRemindedMs > twentyDaysAgoMs) {
      continue;
    }
    const plan = getPlanByCode(row.plan_code);
    const templateKey = msLeft <= oneDayMs ? 'expert_membership_expiry_1d' : 'renewal_reminder';
    const emailLog = logEmail(row.email, row.name, templateKey, {
      name: row.name,
      planName: plan.name,
      monthlyPriceUsd: plan.monthlyPriceUsd,
      expiresAt: row.subscription_expires_at
    });
    if (row.homepage_featured) {
      logEmail(row.email, row.name, 'expert_featured_expiry_reminder', {
        recipientName: row.name,
        expiresAt: row.subscription_expires_at
      });
    }
    markRemindedStmt.run(nowIso, row.id);

    remindersSent.push({
      consultantId: row.id,
      name: row.name,
      email: row.email,
      planName: plan.name,
      expiresAt: row.subscription_expires_at,
      emailId: emailLog?.id
    });
  }

  return {
    ranAt: nowIso,
    remindersSent,
    downgradedAccounts
  };
}

/**
 * Full Scheduled Email Sweep:
 * - Booking 24h & 30m meeting reminders
 * - Project deadline reminders (N days before completion_date)
 * - Incomplete profile reminders (N days after registration)
 * - Daily Admin Platform Summary & Weekly Revenue Report
 */
function runScheduledEmailSweep(forceDigests = false) {
  const renewalReport = runRenewalAndDowngradeCycle();
  const cfg = getEmailScheduleConfig();
  const now = new Date();
  const nowMs = now.getTime();
  const todayStr = now.toISOString().slice(0, 10);

  let booking24hSent = 0;
  let booking30mSent = 0;
  let projectDeadlinesSent = 0;
  let incompleteProfilesSent = 0;
  let digestsSent = 0;

  // 1. Upcoming Meeting Reminders (24h and 30m before)
  const confirmedBookings = db.prepare(`
    SELECT b.*, cu.email AS consultant_email, cu.name AS consultant_name
    FROM bookings b
    JOIN consultants c ON c.id = b.consultant_id
    JOIN users cu ON cu.id = c.user_id
    WHERE b.status = 'confirmed'
      AND (b.reminder_24h_sent = 0 OR b.reminder_30m_sent = 0)
  `).all();

  for (const bk of confirmedBookings) {
    const dt = new Date(`${bk.booking_date}T${bk.start_time || '09:00'}:00Z`).getTime();
    if (Number.isNaN(dt) || dt < nowMs) continue;
    const hoursAway = (dt - nowMs) / 3600000;
    const minsAway = (dt - nowMs) / 60000;
    const mailCtx = {
      clientName: bk.client_name,
      consultantName: bk.consultant_name,
      bookingDate: bk.booking_date,
      startTime: bk.start_time,
      endTime: bk.end_time,
      timezone: bk.timezone,
      meetingLink: bk.meeting_link
    };

    if (!bk.reminder_24h_sent && hoursAway <= (Number(cfg.bookingReminderHoursBefore) || 24)) {
      logEmail(bk.client_email, bk.client_name, 'owner_meeting_24h_reminder', { ...mailCtx, recipientName: bk.client_name });
      logEmail(bk.consultant_email, bk.consultant_name, 'expert_meeting_24h_reminder', { ...mailCtx, recipientName: bk.consultant_name });
      db.prepare('UPDATE bookings SET reminder_24h_sent = 1 WHERE id = ?').run(bk.id);
      booking24hSent++;
    }
    if (!bk.reminder_30m_sent && minsAway <= (Number(cfg.meetingReminderMinutesBefore) || 30)) {
      logEmail(bk.client_email, bk.client_name, 'owner_meeting_30m_reminder', { ...mailCtx, recipientName: bk.client_name });
      logEmail(bk.consultant_email, bk.consultant_name, 'expert_meeting_30m_reminder', { ...mailCtx, recipientName: bk.consultant_name });
      db.prepare('UPDATE bookings SET reminder_30m_sent = 1 WHERE id = ?').run(bk.id);
      booking30mSent++;
    }
  }

  // 2. Project Deadline Reminders (3 days before completion_date)
  const deadlineDays = Number(cfg.projectDeadlineDaysBefore) || 3;
  const openProjects = db.prepare(`
    SELECT l.id, l.title, l.completion_date, l.contact_email, l.contact_name
    FROM leads l
    WHERE l.deadline_reminder_sent = 0
      AND l.completion_date != ''
      AND l.status NOT IN ('Completed', 'Cancelled')
  `).all();
  for (const p of openProjects) {
    const dueMs = new Date(`${p.completion_date}T23:59:59Z`).getTime();
    if (Number.isNaN(dueMs) || dueMs < nowMs) continue;
    if ((dueMs - nowMs) / 86400000 <= deadlineDays) {
      if (p.contact_email) {
        logEmail(p.contact_email, p.contact_name, 'owner_project_deadline_reminder', {
          recipientName: p.contact_name,
          projectTitle: p.title,
          date: p.completion_date
        });
      }
      const eng = db.prepare(`
        SELECT u.email, u.name FROM engagements e
        JOIN consultants c ON c.id = e.consultant_id
        JOIN users u ON u.id = c.user_id
        WHERE e.lead_id = ?
      `).get(p.id);
      if (eng) {
        logEmail(eng.email, eng.name, 'expert_project_deadline_reminder', {
          recipientName: eng.name,
          projectTitle: p.title,
          date: p.completion_date
        });
      }
      db.prepare('UPDATE leads SET deadline_reminder_sent = 1 WHERE id = ?').run(p.id);
      projectDeadlinesSent++;
    }
  }

  // 3. Incomplete Profile Reminders (N days after registration)
  const incompleteAfterDays = Number(cfg.incompleteProfileDaysAfter) || 2;
  const usersNeedingNudge = db.prepare(`
    SELECT u.id, u.email, u.name, u.role, u.company, u.created_at,
           c.github_url, c.linkedin_url
    FROM users u
    LEFT JOIN consultants c ON c.user_id = u.id
    WHERE u.role IN ('client', 'consultant')
      AND u.incomplete_reminder_sent = 0
  `).all();
  for (const u of usersNeedingNudge) {
    const ageDays = (nowMs - new Date(u.created_at).getTime()) / 86400000;
    if (ageDays < incompleteAfterDays) continue;
    const incompleteOwner = u.role === 'client' && !u.company;
    const incompleteExpert = u.role === 'consultant' && (!u.github_url || !u.linkedin_url);
    if (incompleteOwner || incompleteExpert) {
      logEmail(u.email, u.name, u.role === 'consultant' ? 'expert_profile_incomplete' : 'owner_profile_incomplete', {
        recipientName: u.name,
        email: u.email,
        role: u.role
      });
      db.prepare('UPDATE users SET incomplete_reminder_sent = 1 WHERE id = ?').run(u.id);
      incompleteProfilesSent++;
    }
  }

  // 4. Daily Admin Summary & Weekly Revenue Report
  const stateRow = db.prepare("SELECT setting_value_json FROM platform_settings WHERE setting_key = 'email_digest_state'").get();
  let digestState = {};
  try {
    digestState = stateRow ? JSON.parse(stateRow.setting_value_json) : {};
  } catch {
    digestState = {};
  }

  if (forceDigests || digestState.lastDailyDate !== todayStr) {
    const userCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get()?.cnt || 0;
    const projCount = db.prepare('SELECT COUNT(*) AS cnt FROM leads').get()?.cnt || 0;
    const bookingCount = db.prepare('SELECT COUNT(*) AS cnt FROM bookings').get()?.cnt || 0;
    const emailCount = db.prepare('SELECT COUNT(*) AS cnt FROM email_logs').get()?.cnt || 0;
    sendAdminEmail('admin_daily_platform_summary', {
      date: todayStr,
      notes: `Users: ${userCount} | Projects/Leads: ${projCount} | Bookings: ${bookingCount} | Total Emails: ${emailCount}`
    });
    digestState.lastDailyDate = todayStr;
    digestsSent++;
  }

  const weekKey = `${now.getUTCFullYear()}-W${Math.ceil(now.getUTCDate() / 7)}-${now.getUTCMonth() + 1}`;
  if (forceDigests || (now.getUTCDay() === (Number(cfg.weeklyRevenueReportDayUtc) || 1) && digestState.lastWeekKey !== weekKey)) {
    const revUsd = db.prepare("SELECT COALESCE(SUM(amount),0) AS tot FROM payments WHERE status='succeeded' AND currency='USD'").get()?.tot || 0;
    const revInr = db.prepare("SELECT COALESCE(SUM(amount),0) AS tot FROM payments WHERE status='succeeded' AND currency='INR'").get()?.tot || 0;
    sendAdminEmail('admin_weekly_revenue_report', {
      date: todayStr,
      amount: revUsd,
      currency: 'USD',
      notes: `Stripe USD: $${revUsd} | Razorpay INR: ₹${revInr}`
    });
    digestState.lastWeekKey = weekKey;
    digestsSent++;
  }

  db.prepare(`
    INSERT INTO platform_settings (setting_key, setting_value_json, updated_by, updated_at)
    VALUES ('email_digest_state', ?, 'scheduler', ?)
    ON CONFLICT(setting_key) DO UPDATE SET setting_value_json = excluded.setting_value_json, updated_at = excluded.updated_at
  `).run(JSON.stringify(digestState), now.toISOString());

  return {
    ...renewalReport,
    booking24hSent,
    booking30mSent,
    projectDeadlinesSent,
    incompleteProfilesSent,
    digestsSent
  };
}

module.exports = {
  runRenewalAndDowngradeCycle,
  runScheduledEmailSweep
};
