const express = require('express');
const bcrypt = require('bcryptjs');
const {
  db,
  parseJson,
  logEmail,
  sendAdminEmail,
  createNotification,
  getAvailableSlotsForDate,
  getUserNotificationPrefs,
  DEFAULT_NOTIFICATION_PREFS
} = require('./db');
const { TIERS } = require('./constants');
const { requireAuth, requireRole } = require('./auth');

const router = express.Router();

function formatLeadRow(lead) {
  const proposalCount = db
    .prepare('SELECT COUNT(*) AS cnt FROM proposals WHERE lead_id = ?')
    .get(lead.id)?.cnt || 0;
  const matchCount = db
    .prepare('SELECT COUNT(*) AS cnt FROM lead_matches WHERE lead_id = ?')
    .get(lead.id)?.cnt || 0;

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
    startDate: lead.start_date || '',
    completionDate: lead.completion_date || '',
    requiredExperience: lead.required_experience || '',
    preferredLanguage: lead.preferred_language || 'English',
    preferredTimezone: lead.preferred_timezone || 'America/New_York',
    projectType: lead.project_type || 'Hourly',
    attachmentName: lead.attachment_name || '',
    attachmentUrl: lead.attachment_url || '',
    targetDate: lead.target_date || '',
    isFeaturedPost: Boolean(lead.is_featured_post),
    freeForMatched: Boolean(lead.free_for_matched),
    status: lead.status,
    proposalCount,
    matchCount,
    createdAt: lead.created_at
  };
}

// --- 2. Overview Page ---
router.get('/client/overview', requireAuth, (req, res) => {
  const uid = req.user.id;
  const leads = db
    .prepare('SELECT * FROM leads WHERE client_user_id = ? ORDER BY created_at DESC')
    .all(uid);

  const activeStatuses = new Set([
    'open',
    'matched',
    'Published',
    'Receiving proposals',
    'Consultant selected',
    'In progress'
  ]);
  const activeProjects = leads.filter((l) => activeStatuses.has(l.status)).length;

  const matchedConsultantsCount = db
    .prepare(`
      SELECT COUNT(DISTINCT lm.consultant_id) AS cnt
      FROM lead_matches lm
      JOIN leads l ON l.id = lm.lead_id
      WHERE l.client_user_id = ?
    `)
    .get(uid)?.cnt || 0;

  const hiredConsultantsCount = db
    .prepare('SELECT COUNT(DISTINCT consultant_id) AS cnt FROM engagements WHERE client_user_id = ?')
    .get(uid)?.cnt || 0;

  const pendingProposalsCount = db
    .prepare(`
      SELECT COUNT(*) AS cnt
      FROM proposals p
      JOIN leads l ON l.id = p.lead_id
      WHERE l.client_user_id = ? AND p.status IN ('pending', 'shortlisted')
    `)
    .get(uid)?.cnt || 0;

  const upcomingAppointments = db
    .prepare(`
      SELECT b.*, u.name AS consultant_name, c.slug AS consultant_slug, c.headline AS consultant_headline
      FROM bookings b
      JOIN consultants c ON c.id = b.consultant_id
      JOIN users u ON u.id = c.user_id
      WHERE b.client_user_id = ? AND b.status = 'confirmed'
      ORDER BY b.booking_date ASC, b.start_time ASC
      LIMIT 5
    `)
    .all(uid);

  const totalUpcomingBookings = db
    .prepare("SELECT COUNT(*) AS cnt FROM bookings WHERE client_user_id = ? AND status = 'confirmed'")
    .get(uid)?.cnt || 0;

  const unreadMessagesCount = db
    .prepare('SELECT COUNT(*) AS cnt FROM messages WHERE recipient_user_id = ? AND read_at IS NULL')
    .get(uid)?.cnt || 0;

  const totalMessagesCount = db
    .prepare('SELECT COUNT(*) AS cnt FROM messages WHERE sender_user_id = ? OR recipient_user_id = ?')
    .get(uid, uid)?.cnt || 0;

  const recentTransactions = db
    .prepare('SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC LIMIT 5')
    .all(uid);

  const recommendedConsultants = db
    .prepare(`
      SELECT c.*, u.name, u.email
      FROM consultants c
      JOIN users u ON u.id = c.user_id
      WHERE c.account_status = 'active'
      ORDER BY c.tier DESC, c.homepage_featured DESC, c.completed_projects DESC, c.avg_rating DESC
      LIMIT 4
    `)
    .all()
    .map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      headline: r.headline,
      roleType: r.role_type,
      tier: r.tier,
      tierBadge: (TIERS[r.tier] || TIERS[1]).badgeLabel,
      skills: parseJson(r.skills, []).slice(0, 5),
      hourlyMin: r.hourly_min,
      hourlyMax: r.hourly_max,
      completedProjects: r.completed_projects,
      avgRating: r.avg_rating,
      avatarInitials: r.avatar_initials
    }));

  const notifications = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 6')
    .all(uid);

  res.json({
    stats: {
      totalProjects: leads.length,
      activeProjects,
      matchedConsultantsCount,
      hiredConsultantsCount,
      pendingProposalsCount,
      upcomingBookingsCount: totalUpcomingBookings,
      unreadMessagesCount,
      totalMessagesCount,
      recentTransactionsCount: recentTransactions.length
    },
    recentProjects: leads.slice(0, 5).map(formatLeadRow),
    recommendedConsultants,
    upcomingAppointments,
    recentTransactions,
    notifications
  });
});

// --- 5. My Projects (Create, Read, Edit, Status, Delete) ---
router.get('/client/projects', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM leads WHERE client_user_id = ? ORDER BY created_at DESC')
    .all(req.user.id);
  res.json({ items: rows.map(formatLeadRow) });
});

router.post('/client/projects', requireAuth, requireRole('client', 'admin'), (req, res) => {
  const {
    title,
    description,
    subCategory = 'Python',
    skills = [],
    budgetMin = 60,
    budgetMax = 150,
    startDate = '',
    completionDate = '',
    requiredExperience = '',
    preferredLanguage = 'English',
    preferredTimezone = req.user.timezone || 'America/New_York',
    projectType = 'Hourly',
    attachmentName = '',
    attachmentUrl = '',
    status = 'Published',
    isFeaturedPost = false,
    paymentId = null
  } = req.body || {};

  if (!title || !description) {
    return res.status(400).json({ error: 'Project title and description are required.' });
  }
  if (isFeaturedPost && !paymentId) {
    return res.status(402).json({ error: 'Payment confirmation is required for featured project posts.' });
  }

  const parsedSkills = Array.isArray(skills)
    ? skills.map((s) => String(s).trim()).filter(Boolean)
    : String(skills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const now = new Date().toISOString();
  const info = db.prepare(`
    INSERT INTO leads (
      source, client_user_id, title, description, main_category, sub_category,
      skills, budget_min, budget_max, preferred_timezone, target_date,
      start_date, completion_date, required_experience, preferred_language,
      project_type, attachment_name, attachment_url,
      contact_name, contact_email, contact_phone, company_name,
      is_featured_post, free_for_matched, status, created_at
    ) VALUES ('project_post', ?, ?, ?, 'Consultants', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
  `).run(
    req.user.id,
    String(title).trim(),
    String(description).trim(),
    subCategory,
    JSON.stringify(parsedSkills),
    Number(budgetMin) || 60,
    Number(budgetMax) || 150,
    preferredTimezone,
    startDate,
    startDate,
    completionDate,
    requiredExperience,
    preferredLanguage,
    projectType,
    attachmentName,
    attachmentUrl,
    req.user.name,
    req.user.email,
    req.user.phone || '',
    req.user.company || '',
    isFeaturedPost ? 1 : 0,
    status || 'Published',
    now
  );

  createNotification(
    req.user.id,
    'project',
    'Project posted',
    `Your project "${String(title).trim()}" is saved with status "${status || 'Published'}".`
  );

  const projectStatus = status || 'Published';
  logEmail(req.user.email, req.user.name, 'owner_project_created', {
    recipientName: req.user.name,
    projectTitle: String(title).trim(),
    status: projectStatus
  });
  if (projectStatus === 'Pending Approval') {
    logEmail(req.user.email, req.user.name, 'owner_project_submitted', {
      recipientName: req.user.name,
      projectTitle: String(title).trim()
    });
    sendAdminEmail('admin_new_project_approval', {
      projectTitle: String(title).trim(),
      clientName: req.user.name,
      email: req.user.email
    });
  } else if (projectStatus === 'Published' || projectStatus === 'Receiving proposals') {
    logEmail(req.user.email, req.user.name, 'owner_project_published', {
      recipientName: req.user.name,
      projectTitle: String(title).trim()
    });
    const experts = db.prepare(`
      SELECT u.email, u.name FROM consultants c JOIN users u ON u.id = c.user_id
      WHERE c.account_status = 'active' ORDER BY c.tier DESC LIMIT 3
    `).all();
    for (const ex of experts) {
      logEmail(ex.email, ex.name, 'expert_new_project_posted', {
        recipientName: ex.name,
        projectTitle: String(title).trim(),
        budgetMin,
        budgetMax
      });
    }
  }

  const created = db.prepare('SELECT * FROM leads WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ project: formatLeadRow(created) });
});

router.put('/client/projects/:id', requireAuth, (req, res) => {
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(Number(req.params.id));
  if (!lead) return res.status(404).json({ error: 'Project not found.' });
  if (lead.client_user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized to edit this project.' });
  }

  const b = req.body || {};
  const parsedSkills = Array.isArray(b.skills)
    ? b.skills
    : typeof b.skills === 'string'
    ? b.skills.split(',').map((s) => s.trim()).filter(Boolean)
    : parseJson(lead.skills, []);

  db.prepare(`
    UPDATE leads
    SET title = ?,
        description = ?,
        sub_category = ?,
        skills = ?,
        budget_min = ?,
        budget_max = ?,
        start_date = ?,
        completion_date = ?,
        required_experience = ?,
        preferred_language = ?,
        preferred_timezone = ?,
        project_type = ?,
        attachment_name = ?,
        attachment_url = ?,
        status = ?
    WHERE id = ?
  `).run(
    b.title ?? lead.title,
    b.description ?? lead.description,
    b.subCategory ?? lead.sub_category,
    JSON.stringify(parsedSkills),
    Number(b.budgetMin ?? lead.budget_min),
    Number(b.budgetMax ?? lead.budget_max),
    b.startDate ?? lead.start_date,
    b.completionDate ?? lead.completion_date,
    b.requiredExperience ?? lead.required_experience,
    b.preferredLanguage ?? lead.preferred_language,
    b.preferredTimezone ?? lead.preferred_timezone,
    b.projectType ?? lead.project_type,
    b.attachmentName ?? lead.attachment_name,
    b.attachmentUrl ?? lead.attachment_url,
    b.status ?? lead.status,
    lead.id
  );

  const nextStatus = b.status ?? lead.status;
  const nextTitle = b.title ?? lead.title;
  if (nextStatus !== lead.status) {
    if (nextStatus === 'Completed') {
      createNotification(
        req.user.id,
        'project_completed',
        'Project marked completed',
        `Project "${nextTitle}" was marked completed. Leave a review for your consultant.`
      );
      logEmail(req.user.email, req.user.name, 'owner_project_completed', {
        recipientName: req.user.name,
        projectTitle: nextTitle
      });
      logEmail(req.user.email, req.user.name, 'owner_submit_review', {
        recipientName: req.user.name,
        projectTitle: nextTitle
      });
    } else if (nextStatus === 'Cancelled') {
      logEmail(req.user.email, req.user.name, 'owner_project_cancelled', {
        recipientName: req.user.name,
        projectTitle: nextTitle
      });
    } else if (nextStatus === 'Published') {
      logEmail(req.user.email, req.user.name, 'owner_project_published', {
        recipientName: req.user.name,
        projectTitle: nextTitle
      });
    } else {
      logEmail(req.user.email, req.user.name, 'owner_project_status_updated', {
        recipientName: req.user.name,
        projectTitle: nextTitle,
        status: nextStatus
      });
    }
  }

  const updated = db.prepare('SELECT * FROM leads WHERE id = ?').get(lead.id);
  res.json({ project: formatLeadRow(updated) });
});

router.delete('/client/projects/:id', requireAuth, (req, res) => {
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(Number(req.params.id));
  if (!lead) return res.status(404).json({ error: 'Project not found.' });
  if (lead.client_user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized to delete this project.' });
  }
  db.prepare('DELETE FROM leads WHERE id = ?').run(lead.id);
  res.json({ ok: true });
});

// --- 6. My Proposals ---
router.get('/client/proposals', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT p.*, l.title AS project_title, l.status AS project_status,
           c.slug AS consultant_slug, c.headline AS consultant_headline,
           c.experience AS consultant_experience, c.bio AS consultant_bio,
           c.tier, c.completed_projects, c.github_url, c.linkedin_url, c.skills AS consultant_skills,
           u.name AS consultant_name, u.email AS consultant_email
    FROM proposals p
    JOIN leads l ON l.id = p.lead_id
    JOIN consultants c ON c.id = p.consultant_id
    JOIN users u ON u.id = c.user_id
    WHERE l.client_user_id = ?
    ORDER BY p.created_at DESC
  `).all(req.user.id);

  for (const r of rows) {
    if (r.status === 'pending' && r.consultant_email) {
      db.prepare("UPDATE proposals SET status = 'viewed' WHERE id = ? AND status = 'pending'").run(r.id);
      logEmail(r.consultant_email, r.consultant_name, 'expert_proposal_viewed', {
        recipientName: r.consultant_name,
        projectTitle: r.project_title
      });
    }
  }

  res.json({
    items: rows.map((r) => ({
      id: r.id,
      leadId: r.lead_id,
      projectTitle: r.project_title,
      projectStatus: r.project_status,
      consultantId: r.consultant_id,
      consultantName: r.consultant_name,
      consultantSlug: r.consultant_slug,
      consultantHeadline: r.consultant_headline,
      relevantExperience: r.consultant_experience || r.consultant_bio,
      skills: parseJson(r.consultant_skills, []),
      tier: r.tier,
      tierBadge: (TIERS[r.tier] || TIERS[1]).badgeLabel,
      completedProjects: r.completed_projects,
      githubUrl: r.github_url,
      linkedinUrl: r.linkedin_url,
      pitch: r.pitch,
      proposedBudget: r.proposed_budget,
      estimatedTimeline: r.estimated_timeline,
      status: r.status,
      createdAt: r.created_at
    }))
  });
});

router.patch('/client/proposals/:id/status', requireAuth, (req, res) => {
  const { status } = req.body || {};
  if (!['shortlisted', 'accepted', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid proposal status.' });
  }

  const row = db.prepare(`
    SELECT p.*, l.client_user_id, l.title AS project_title, u.name AS consultant_name, u.email AS consultant_email
    FROM proposals p
    JOIN leads l ON l.id = p.lead_id
    JOIN consultants c ON c.id = p.consultant_id
    JOIN users u ON u.id = c.user_id
    WHERE p.id = ?
  `).get(Number(req.params.id));

  if (!row) return res.status(404).json({ error: 'Proposal not found.' });
  if (row.client_user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized to manage this proposal.' });
  }

  db.prepare('UPDATE proposals SET status = ? WHERE id = ?').run(status, row.id);

  if (status === 'shortlisted') {
    logEmail(row.consultant_email, row.consultant_name, 'expert_proposal_shortlisted', {
      recipientName: row.consultant_name,
      projectTitle: row.project_title
    });
  } else if (status === 'rejected') {
    logEmail(row.consultant_email, row.consultant_name, 'expert_proposal_rejected', {
      recipientName: row.consultant_name,
      projectTitle: row.project_title
    });
  }

  if (status === 'accepted') {
    db.prepare("UPDATE leads SET status = 'Consultant selected' WHERE id = ?").run(row.lead_id);
    const existsEng = db
      .prepare('SELECT id FROM engagements WHERE client_user_id = ? AND consultant_id = ? AND lead_id = ?')
      .get(row.client_user_id, row.consultant_id, row.lead_id);
    if (!existsEng) {
      db.prepare(`
        INSERT INTO engagements (client_user_id, consultant_id, lead_id, project_title, work_status, agreement_details, deliverables_notes, created_at)
        VALUES (?, ?, ?, ?, 'Active', ?, '', ?)
      `).run(
        row.client_user_id,
        row.consultant_id,
        row.lead_id,
        row.project_title,
        `Accepted proposal · $${row.proposed_budget}/hr · Timeline: ${row.estimated_timeline}`,
        new Date().toISOString()
      );
    }
    logEmail(row.consultant_email, row.consultant_name, 'expert_proposal_accepted', {
      recipientName: row.consultant_name,
      projectTitle: row.project_title,
      clientName: req.user.name
    });
    logEmail(row.consultant_email, row.consultant_name, 'expert_project_assigned', {
      recipientName: row.consultant_name,
      projectTitle: row.project_title,
      clientName: req.user.name
    });
    logEmail(req.user.email, req.user.name, 'owner_lead_status_update', {
      recipientName: req.user.name,
      projectTitle: row.project_title,
      leadStatus: 'Consultant selected',
      consultantName: row.consultant_name
    });
    createNotification(
      row.client_user_id,
      'proposal_accepted',
      'Consultant hired',
      `You accepted ${row.consultant_name}'s proposal for "${row.project_title}".`
    );
  }

  res.json({ ok: true, status });
});

// --- 7. My Consultants ---
router.get('/client/consultants', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT e.*, u.name AS consultant_name, u.email AS consultant_email,
           c.slug AS consultant_slug, c.headline AS consultant_headline,
           c.tier, c.hourly_min, c.hourly_max, c.github_url, c.linkedin_url, c.avatar_initials
    FROM engagements e
    JOIN consultants c ON c.id = e.consultant_id
    JOIN users u ON u.id = c.user_id
    WHERE e.client_user_id = ?
    ORDER BY e.created_at DESC
  `).all(req.user.id);

  const items = rows.map((r) => {
    const consultationsCount = db
      .prepare('SELECT COUNT(*) AS cnt FROM bookings WHERE client_user_id = ? AND consultant_id = ?')
      .get(req.user.id, r.consultant_id)?.cnt || 0;
    const review = db
      .prepare('SELECT id, rating FROM reviews WHERE client_user_id = ? AND consultant_id = ? ORDER BY created_at DESC LIMIT 1')
      .get(req.user.id, r.consultant_id);
    return {
      id: r.id,
      consultantId: r.consultant_id,
      consultantName: r.consultant_name,
      consultantSlug: r.consultant_slug,
      consultantHeadline: r.consultant_headline,
      tier: r.tier,
      tierBadge: (TIERS[r.tier] || TIERS[1]).badgeLabel,
      avatarInitials: r.avatar_initials,
      projectTitle: r.project_title,
      workStatus: r.work_status,
      agreementDetails: r.agreement_details,
      deliverablesNotes: r.deliverables_notes,
      consultationsCount,
      reviewed: Boolean(review),
      reviewRating: review ? review.rating : null,
      createdAt: r.created_at
    };
  });

  res.json({ items });
});

router.patch('/client/consultants/:id', requireAuth, (req, res) => {
  const eng = db.prepare('SELECT * FROM engagements WHERE id = ?').get(Number(req.params.id));
  if (!eng) return res.status(404).json({ error: 'Engagement not found.' });
  if (eng.client_user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized.' });
  }
  const { workStatus, agreementDetails, deliverablesNotes } = req.body || {};
  db.prepare(`
    UPDATE engagements
    SET work_status = ?, agreement_details = ?, deliverables_notes = ?
    WHERE id = ?
  `).run(
    workStatus ?? eng.work_status,
    agreementDetails ?? eng.agreement_details,
    deliverablesNotes ?? eng.deliverables_notes,
    eng.id
  );
  if (workStatus === 'Completed' && eng.work_status !== 'Completed') {
    createNotification(
      req.user.id,
      'review_requested',
      'Review requested',
      `"${eng.project_title}" is completed. Submit your rating and feedback in Reviews & Ratings.`
    );
    logEmail(req.user.email, req.user.name, 'owner_project_completed', {
      recipientName: req.user.name,
      projectTitle: eng.project_title
    });
    logEmail(req.user.email, req.user.name, 'owner_submit_review', {
      recipientName: req.user.name,
      projectTitle: eng.project_title
    });
    const exUser = db.prepare('SELECT u.email, u.name FROM consultants c JOIN users u ON u.id = c.user_id WHERE c.id = ?').get(eng.consultant_id);
    if (exUser) {
      logEmail(exUser.email, exUser.name, 'expert_project_completed', {
        recipientName: exUser.name,
        projectTitle: eng.project_title
      });
    }
  }
  res.json({ ok: true });
});

// --- 9. My Bookings (Reschedule / Cancel) ---
router.patch('/client/bookings/:id/reschedule', requireAuth, (req, res) => {
  const { bookingDate, startTime } = req.body || {};
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(Number(req.params.id));
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  if (booking.client_user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized to reschedule this booking.' });
  }

  const cRow = db
    .prepare('SELECT c.*, u.name AS consultant_name, u.email AS consultant_email FROM consultants c JOIN users u ON u.id = c.user_id WHERE c.id = ?')
    .get(booking.consultant_id);
  const openSlots = getAvailableSlotsForDate(cRow, bookingDate);
  const matchedSlot = openSlots.find((s) => s.startTime === startTime);
  if (!matchedSlot) {
    return res.status(409).json({ error: 'Selected time slot is unavailable on that date.' });
  }

  db.prepare(`
    UPDATE bookings SET booking_date = ?, start_time = ?, end_time = ?, status = 'confirmed' WHERE id = ?
  `).run(bookingDate, matchedSlot.startTime, matchedSlot.endTime, booking.id);

  logEmail(booking.client_email, booking.client_name, 'owner_booking_rescheduled', {
    recipientName: booking.client_name,
    clientName: booking.client_name,
    consultantName: cRow.consultant_name,
    bookingDate,
    startTime: matchedSlot.startTime,
    endTime: matchedSlot.endTime,
    timezone: cRow.timezone,
    topic: `${booking.topic} (Rescheduled)`,
    feeAmount: booking.fee_amount,
    meetingLink: booking.meeting_link
  });
  logEmail(cRow.consultant_email, cRow.consultant_name, 'expert_booking_rescheduled', {
    recipientName: cRow.consultant_name,
    clientName: booking.client_name,
    consultantName: cRow.consultant_name,
    bookingDate,
    startTime: matchedSlot.startTime,
    endTime: matchedSlot.endTime,
    timezone: cRow.timezone,
    meetingLink: booking.meeting_link
  });

  createNotification(
    req.user.id,
    'booking',
    'Consultation rescheduled',
    `Booking with ${cRow.consultant_name} moved to ${bookingDate} at ${matchedSlot.startTime}.`
  );

  res.json({ ok: true });
});

router.patch('/client/bookings/:id/cancel', requireAuth, (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(Number(req.params.id));
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  if (booking.client_user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized to cancel this booking.' });
  }
  db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(booking.id);
  const cRow = db.prepare('SELECT u.email, u.name FROM consultants c JOIN users u ON u.id = c.user_id WHERE c.id = ?').get(booking.consultant_id);
  logEmail(booking.client_email, booking.client_name, 'owner_booking_cancelled', {
    recipientName: booking.client_name,
    bookingDate: booking.booking_date,
    startTime: booking.start_time,
    consultantName: cRow?.name || 'Consultant'
  });
  if (cRow) {
    logEmail(cRow.email, cRow.name, 'expert_booking_cancelled', {
      recipientName: cRow.name,
      bookingDate: booking.booking_date,
      startTime: booking.start_time,
      clientName: booking.client_name
    });
  }
  createNotification(
    req.user.id,
    'booking_cancelled',
    'Booking cancelled',
    `Your consultation on ${booking.booking_date} (${booking.start_time}) was cancelled.`
  );
  res.json({ ok: true });
});

// --- 11. Client Reviews ---
router.get('/client/reviews', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT r.*, u.name AS consultant_name, c.slug AS consultant_slug
    FROM reviews r
    JOIN consultants c ON c.id = r.consultant_id
    JOIN users u ON u.id = c.user_id
    WHERE r.client_user_id = ?
    ORDER BY r.created_at DESC
  `).all(req.user.id);
  res.json({ items: rows });
});

// --- 12. Payments & Billing + Refunds ---
router.get('/client/payments', requireAuth, (req, res) => {
  const items = db
    .prepare('SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user.id)
    .map((p) => ({ ...p, metadata: parseJson(p.metadata, {}) }));

  const refundRequests = db
    .prepare('SELECT * FROM refund_requests WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user.id);

  res.json({ items, refundRequests });
});

router.post('/client/refunds', requireAuth, (req, res) => {
  const { paymentId, reason } = req.body || {};
  if (!paymentId || !reason) {
    return res.status(400).json({ error: 'Payment and reason are required.' });
  }
  const pay = db.prepare('SELECT * FROM payments WHERE id = ? AND user_id = ?').get(Number(paymentId), req.user.id);
  if (!pay) return res.status(404).json({ error: 'Payment record not found.' });

  const now = new Date().toISOString();
  const info = db.prepare(`
    INSERT INTO refund_requests (user_id, payment_id, reason, status, created_at)
    VALUES (?, ?, ?, 'submitted', ?)
  `).run(req.user.id, pay.id, String(reason).trim(), now);

  logEmail(req.user.email, req.user.name, 'owner_refund_initiated', {
    recipientName: req.user.name,
    paymentId: pay.id,
    currency: pay.currency,
    amount: pay.amount,
    reason
  });
  sendAdminEmail('admin_refund_request', {
    paymentId: pay.id,
    email: req.user.email,
    currency: pay.currency,
    amount: pay.amount,
    reason
  });
  createNotification(
    req.user.id,
    'refund',
    'Refund request submitted',
    `Refund request #${info.lastInsertRowid} for payment ${pay.gateway_payment_id} has been logged for admin review.`
  );

  res.status(201).json({ id: info.lastInsertRowid, status: 'submitted' });
});

// --- 13. Company Profile ---
router.get('/client/company-profile', requireAuth, (req, res) => {
  const row = db.prepare(`
    SELECT id, name, email, country, timezone, company, project_description,
           company_logo, website, industry, company_size, location, phone,
           company_description, preferred_technologies, business_requirements
    FROM users WHERE id = ?
  `).get(req.user.id);
  res.json({
    profile: {
      name: row.name,
      email: row.email,
      country: row.country,
      timezone: row.timezone,
      company: row.company,
      projectDescription: row.project_description,
      companyLogo: row.company_logo,
      website: row.website,
      industry: row.industry,
      companySize: row.company_size,
      location: row.location,
      phone: row.phone,
      companyDescription: row.company_description,
      preferredTechnologies: row.preferred_technologies,
      businessRequirements: row.business_requirements
    }
  });
});

router.put('/client/company-profile', requireAuth, (req, res) => {
  const b = req.body || {};
  db.prepare(`
    UPDATE users
    SET name = ?,
        company = ?,
        country = ?,
        timezone = ?,
        company_logo = ?,
        website = ?,
        industry = ?,
        company_size = ?,
        location = ?,
        phone = ?,
        company_description = ?,
        preferred_technologies = ?,
        business_requirements = ?
    WHERE id = ?
  `).run(
    b.name ?? req.user.name,
    b.company ?? req.user.company,
    b.country ?? req.user.country,
    b.timezone ?? req.user.timezone,
    b.companyLogo ?? '',
    b.website ?? '',
    b.industry ?? '',
    b.companySize ?? '',
    b.location ?? '',
    b.phone ?? '',
    b.companyDescription ?? '',
    b.preferredTechnologies ?? '',
    b.businessRequirements ?? '',
    req.user.id
  );
  logEmail(req.user.email, b.name ?? req.user.name, 'owner_profile_updated', {
    recipientName: b.name ?? req.user.name,
    company: b.company ?? req.user.company,
    email: req.user.email
  });
  res.json({ ok: true });
});

// --- 16. Account Security Settings & Notification Preferences ---
router.put('/auth/password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ error: 'Current password and new password (min 6 chars) are required.' });
  }
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!row || !bcrypt.compareSync(String(currentPassword), row.password_hash)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }
  const nextHash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(nextHash, req.user.id);
  logEmail(
    req.user.email,
    req.user.name,
    req.user.role === 'consultant' ? 'expert_password_changed' : 'owner_password_changed',
    { recipientName: req.user.name, email: req.user.email, role: req.user.role }
  );
  res.json({ ok: true });
});

router.get('/notification-preferences', requireAuth, (req, res) => {
  const prefs = getUserNotificationPrefs(req.user.id);
  res.json({ preferences: prefs, defaults: DEFAULT_NOTIFICATION_PREFS });
});

router.put('/notification-preferences', requireAuth, (req, res) => {
  const current = getUserNotificationPrefs(req.user.id);
  const incoming = req.body?.preferences || req.body || {};
  const merged = {
    ...current,
    loginAlerts: incoming.loginAlerts !== undefined ? Boolean(incoming.loginAlerts) : current.loginAlerts,
    newProjectOpportunities: incoming.newProjectOpportunities !== undefined ? Boolean(incoming.newProjectOpportunities) : current.newProjectOpportunities,
    proposalUpdates: incoming.proposalUpdates !== undefined ? Boolean(incoming.proposalUpdates) : current.proposalUpdates,
    leadNotifications: incoming.leadNotifications !== undefined ? Boolean(incoming.leadNotifications) : current.leadNotifications,
    projectUpdates: incoming.projectUpdates !== undefined ? Boolean(incoming.projectUpdates) : current.projectUpdates,
    bookingReminders: incoming.bookingReminders !== undefined ? Boolean(incoming.bookingReminders) : current.bookingReminders,
    newMessages: incoming.newMessages !== undefined ? Boolean(incoming.newMessages) : current.newMessages,
    consultationUpdates: incoming.consultationUpdates !== undefined ? Boolean(incoming.consultationUpdates) : current.consultationUpdates,
    platformNews: incoming.platformNews !== undefined ? Boolean(incoming.platformNews) : current.platformNews,
    productUpdates: incoming.productUpdates !== undefined ? Boolean(incoming.productUpdates) : current.productUpdates,
    promotionalEmails: incoming.promotionalEmails !== undefined ? Boolean(incoming.promotionalEmails) : current.promotionalEmails,
    passwordChanges: true,
    accountVerification: true
  };
  db.prepare('UPDATE users SET notification_prefs_json = ? WHERE id = ?').run(JSON.stringify(merged), req.user.id);
  res.json({ ok: true, preferences: merged });
});

// --- 14. Notifications ---
router.get('/notifications', requireAuth, (req, res) => {
  const items = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 40')
    .all(req.user.id);
  const unreadCount = items.filter((n) => !n.is_read).length;
  res.json({ items, unreadCount });
});

router.patch('/notifications/:id/read', requireAuth, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(
    Number(req.params.id),
    req.user.id
  );
  res.json({ ok: true });
});

router.post('/notifications/read-all', requireAuth, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ ok: true });
});

module.exports = router;
