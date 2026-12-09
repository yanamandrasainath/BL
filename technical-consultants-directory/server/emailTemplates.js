// Branded HTML Email System: 12 Reusable Template Designs + Complete 102-Event Catalog

const DEFAULT_EMAIL_BRANDING = {
  brandName: 'StackBridge',
  tagline: 'TechBridge / BusinessLabs Technical Consultants',
  logoUrl: '',
  headerBg: '#0F172A',
  accentColor: '#1D4ED8',
  supportEmail: 'support@stackbridge.io',
  baseUrl: 'http://localhost:3000',
  footerText: 'You received this email from StackBridge Technical Consultants Directory.'
};

const EMAIL_TEMPLATE_DESIGNS = {
  welcome_template: {
    key: 'welcome_template',
    label: 'Welcome Template',
    purpose: 'Registration and onboarding',
    badgeBg: '#EFF6FF',
    badgeBorder: '#BFDBFE',
    badgeColor: '#1D4ED8',
    defaultCta: 'Open Your Workspace'
  },
  verification_template: {
    key: 'verification_template',
    label: 'Verification Template',
    purpose: 'Email and profile verification',
    badgeBg: '#ECFDF5',
    badgeBorder: '#A7F3D0',
    badgeColor: '#047857',
    defaultCta: 'Complete Verification'
  },
  status_update_template: {
    key: 'status_update_template',
    label: 'Status Update Template',
    purpose: 'Project, profile and booking updates',
    badgeBg: '#F8FAFC',
    badgeBorder: '#CBD5E1',
    badgeColor: '#334155',
    defaultCta: 'View Project Details'
  },
  membership_template: {
    key: 'membership_template',
    label: 'Membership Template',
    purpose: 'Membership upgrades and renewals',
    badgeBg: '#FEF3C7',
    badgeBorder: '#FDE68A',
    badgeColor: '#92400E',
    defaultCta: 'Manage Membership'
  },
  payment_template: {
    key: 'payment_template',
    label: 'Payment Template',
    purpose: 'Receipts, failures and refunds',
    badgeBg: '#ECFDF5',
    badgeBorder: '#A7F3D0',
    badgeColor: '#065F46',
    defaultCta: 'View Payments & Invoices'
  },
  lead_template: {
    key: 'lead_template',
    label: 'Lead Template',
    purpose: 'New leads and lead purchases',
    badgeBg: '#EFF6FF',
    badgeBorder: '#93C5FD',
    badgeColor: '#1E40AF',
    defaultCta: 'View Client Lead'
  },
  proposal_template: {
    key: 'proposal_template',
    label: 'Proposal Template',
    purpose: 'Proposal status updates',
    badgeBg: '#F0FDFA',
    badgeBorder: '#99F6E4',
    badgeColor: '#0F766E',
    defaultCta: 'Review Proposals'
  },
  booking_template: {
    key: 'booking_template',
    label: 'Booking Template',
    purpose: 'Meeting confirmations and reminders',
    badgeBg: '#F0FDFA',
    badgeBorder: '#99F6E4',
    badgeColor: '#0F766E',
    defaultCta: 'View Consultation'
  },
  message_template: {
    key: 'message_template',
    label: 'Message Template',
    purpose: 'New message alerts',
    badgeBg: '#EFF6FF',
    badgeBorder: '#BFDBFE',
    badgeColor: '#1D4ED8',
    defaultCta: 'Reply in Messages'
  },
  review_template: {
    key: 'review_template',
    label: 'Review Template',
    purpose: 'Rating and review requests',
    badgeBg: '#FFFBEB',
    badgeBorder: '#FDE68A',
    badgeColor: '#B45309',
    defaultCta: 'View or Leave Review'
  },
  support_template: {
    key: 'support_template',
    label: 'Support Template',
    purpose: 'Contact and complaint responses',
    badgeBg: '#F8FAFC',
    badgeBorder: '#CBD5E1',
    badgeColor: '#1E293B',
    defaultCta: 'Open Support Center'
  },
  admin_alert_template: {
    key: 'admin_alert_template',
    label: 'Admin Alert Template',
    purpose: 'Important platform operations',
    badgeBg: '#FEF2F2',
    badgeBorder: '#FECACA',
    badgeColor: '#991B1B',
    defaultCta: 'Open Admin Panel'
  }
};

// Complete Catalog: 40 Company Owner + 47 Technical Expert + 15 Admin events = 102 events
const EMAIL_EVENT_CATALOG = [
  // ================= 1. COMPANY OWNER (40) =================
  // A. Account & Profile
  { key: 'owner_welcome', audience: 'owner', category: 'Account & Profile', title: 'Welcome Email', designKey: 'welcome_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Congratulations! Welcome to StackBridge, {name}', defaultIntro: 'Your Company Owner workspace is ready. Browse fractional CTOs, post requirements, or run Get Matched.', ctaLabel: 'Open Company Dashboard', ctaPath: '/dashboard/client' },
  { key: 'owner_email_verification', audience: 'owner', category: 'Account & Profile', title: 'Email Verification', designKey: 'verification_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Verify your email address for StackBridge', defaultIntro: 'Please confirm your email address to secure your Company Owner account and enable full notifications.', ctaLabel: 'Verify Email Address', ctaPath: '/verify-email' },
  { key: 'owner_email_verified', audience: 'owner', category: 'Account & Profile', title: 'Email Verified', designKey: 'verification_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Email verified successfully — StackBridge', defaultIntro: 'Thank you for confirming your email address. Your account verification is complete.', ctaLabel: 'Go to Dashboard', ctaPath: '/dashboard/client' },
  { key: 'owner_profile_incomplete', audience: 'owner', category: 'Account & Profile', title: 'Profile Completion Reminder', designKey: 'status_update_template', prefCategory: 'marketing', mandatory: false, defaultTiming: '2 days after registration', defaultSubject: 'Complete your company profile to attract vetted CTOs', defaultIntro: 'Adding your industry, preferred stack, and company profile helps fractional CTOs respond faster with accurate proposals.', ctaLabel: 'Complete Company Profile', ctaPath: '/dashboard/client' },
  { key: 'owner_profile_updated', audience: 'owner', category: 'Account & Profile', title: 'Profile Updated Confirmation', designKey: 'status_update_template', prefCategory: 'security', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Company profile updated — StackBridge', defaultIntro: 'Your company details and technology preferences have been saved.', ctaLabel: 'View Company Profile', ctaPath: '/dashboard/client' },
  { key: 'owner_password_reset', audience: 'owner', category: 'Account & Profile', title: 'Password Reset', designKey: 'verification_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Reset your StackBridge password', defaultIntro: 'We received a password reset request for your Company Owner account. Use the verification code or button below.', ctaLabel: 'Reset Password', ctaPath: '/signin' },
  { key: 'owner_password_changed', audience: 'owner', category: 'Account & Profile', title: 'Password Changed Alert', designKey: 'verification_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Security Alert: Your StackBridge password was changed', defaultIntro: 'Your account password was updated. If you did not authorize this change, contact support immediately.', ctaLabel: 'Review Security Settings', ctaPath: '/dashboard/client' },
  { key: 'owner_new_login_alert', audience: 'owner', category: 'Account & Profile', title: 'New Login Alert', designKey: 'verification_template', prefCategory: 'security', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'New sign-in detected on your StackBridge account', defaultIntro: 'A sign-in occurred on your Company Owner account. Review the session details below.', ctaLabel: 'Open Dashboard', ctaPath: '/dashboard/client' },

  // B. Project Emails
  { key: 'owner_project_created', audience: 'owner', category: 'Project Emails', title: 'Project Created', designKey: 'status_update_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Project saved: {projectTitle}', defaultIntro: 'Your project requirement has been saved to your Company Owner workspace.', ctaLabel: 'Manage Projects', ctaPath: '/dashboard/client' },
  { key: 'owner_project_submitted', audience: 'owner', category: 'Project Emails', title: 'Project Submitted for Approval', designKey: 'status_update_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Project submitted for review: {projectTitle}', defaultIntro: 'Your project has been submitted to our moderation team for review before publishing.', ctaLabel: 'View Project Status', ctaPath: '/dashboard/client' },
  { key: 'owner_project_approved', audience: 'owner', category: 'Project Emails', title: 'Project Approved', designKey: 'status_update_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately after admin decision', defaultSubject: 'Approved: {projectTitle} is ready', defaultIntro: 'Great news — an administrator approved your project post.', ctaLabel: 'View Live Project', ctaPath: '/dashboard/client' },
  { key: 'owner_project_rejected', audience: 'owner', category: 'Project Emails', title: 'Project Rejected', designKey: 'status_update_template', prefCategory: 'projects_leads', mandatory: true, defaultTiming: 'Immediately after admin decision', defaultSubject: 'Action needed on your project: {projectTitle}', defaultIntro: 'Your project post requires edits before it can be published. See the administrator note below.', ctaLabel: 'Edit Project', ctaPath: '/dashboard/client' },
  { key: 'owner_project_published', audience: 'owner', category: 'Project Emails', title: 'Project Published', designKey: 'status_update_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Live on StackBridge: {projectTitle}', defaultIntro: 'Your project is now visible to relevant fractional CTOs and technical consultants.', ctaLabel: 'View Proposals', ctaPath: '/dashboard/client' },
  { key: 'owner_new_proposal', audience: 'owner', category: 'Project Emails', title: 'New Proposal Received', designKey: 'proposal_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'New proposal from {consultantName} for {projectTitle}', defaultIntro: 'A technical expert submitted a new bid/proposal on your project. Compare rate, hours, and portfolio.', ctaLabel: 'Compare Proposal', ctaPath: '/dashboard/client' },
  { key: 'owner_proposal_updated', audience: 'owner', category: 'Project Emails', title: 'Proposal Updated', designKey: 'proposal_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Proposal updated by {consultantName} — {projectTitle}', defaultIntro: 'An expert revised their proposed scope, budget, or timeline on your project.', ctaLabel: 'Review Updated Proposal', ctaPath: '/dashboard/client' },
  { key: 'owner_project_deadline_reminder', audience: 'owner', category: 'Project Emails', title: 'Project Deadline Reminder', designKey: 'status_update_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: '3 days before deadline', defaultSubject: 'Upcoming project deadline: {projectTitle}', defaultIntro: 'Your target completion date is approaching in 3 days. Check deliverables or extend dates if needed.', ctaLabel: 'Check Project Progress', ctaPath: '/dashboard/client' },
  { key: 'owner_project_status_updated', audience: 'owner', category: 'Project Emails', title: 'Project Status Updated', designKey: 'status_update_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Project status updated to {status}: {projectTitle}', defaultIntro: 'The workflow state of your project changed. View the latest summary below.', ctaLabel: 'Open Project', ctaPath: '/dashboard/client' },
  { key: 'owner_project_completed', audience: 'owner', category: 'Project Emails', title: 'Project Completed', designKey: 'review_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Project Completed: {projectTitle}', defaultIntro: 'Congratulations on completing your project! Please verify handover documentation and leave a client review.', ctaLabel: 'Leave Review & View Docs', ctaPath: '/dashboard/client' },
  { key: 'owner_project_cancelled', audience: 'owner', category: 'Project Emails', title: 'Project Cancelled', designKey: 'status_update_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Project Cancelled: {projectTitle}', defaultIntro: 'This project requirement has been marked as cancelled in your workspace.', ctaLabel: 'View My Projects', ctaPath: '/dashboard/client' },

  // C. Consultant Matching & Lead Emails
  { key: 'owner_get_matched_received', audience: 'owner', category: 'Consultant Matching & Leads', title: 'Get Matched Request Received', designKey: 'lead_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Get Matched request received: {projectTitle}', defaultIntro: 'We received your matching requirements and distributed them to qualified specialists as free leads.', ctaLabel: 'View Matched Experts', ctaPath: '/dashboard/client' },
  { key: 'owner_ai_recommendations', audience: 'owner', category: 'Consultant Matching & Leads', title: 'AI Consultant Recommendations', designKey: 'lead_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'AI Advisor matched {matchCount} consultants for {projectTitle}', defaultIntro: 'Our AI Consultant Assistant ranked eligible technical experts based on your stack, budget, and timezone.', ctaLabel: 'Review AI Matches', ctaPath: '/ai-advisor' },
  { key: 'owner_consultant_match', audience: 'owner', category: 'Consultant Matching & Leads', title: 'Consultant Match Notification', designKey: 'lead_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Suitable technical experts matched for {projectTitle}', defaultIntro: 'Top-ranked consultants matching your skills and availability have been connected to your request.', ctaLabel: 'Browse Matches', ctaPath: '/dashboard/client' },
  { key: 'owner_consultant_interested', audience: 'owner', category: 'Consultant Matching & Leads', title: 'Consultant Interested', designKey: 'lead_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: '{consultantName} expressed interest in {projectTitle}', defaultIntro: 'A technical consultant unlocked or marked interest in your project inquiry.', ctaLabel: 'View Consultant Profile', ctaPath: '/dashboard/client' },
  { key: 'owner_lead_assigned', audience: 'owner', category: 'Consultant Matching & Leads', title: 'Lead Assignment Confirmation', designKey: 'lead_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Lead assigned to {consultantName}', defaultIntro: 'Your project inquiry has been formally assigned to a technical expert.', ctaLabel: 'Open My Consultants', ctaPath: '/dashboard/client' },
  { key: 'owner_lead_status_update', audience: 'owner', category: 'Consultant Matching & Leads', title: 'Lead Status Update', designKey: 'status_update_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Lead status update: {leadStatus} ({projectTitle})', defaultIntro: 'Your matched inquiry status was updated. See the current stage below.', ctaLabel: 'Check Lead Progress', ctaPath: '/dashboard/client' },

  // D. Booking Emails
  { key: 'owner_booking_requested', audience: 'owner', category: 'Booking Emails', title: 'Booking Request Sent', designKey: 'booking_template', prefCategory: 'bookings_messages', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Consultation request scheduled with {consultantName}', defaultIntro: 'Your consultation slot request has been recorded and shared with the consultant.', ctaLabel: 'Manage Bookings', ctaPath: '/dashboard/client' },
  { key: 'owner_booking_confirmed', audience: 'owner', category: 'Booking Emails', title: 'Booking Confirmed', designKey: 'booking_template', prefCategory: 'bookings_messages', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Consultation Confirmed: {bookingDate} at {startTime}', defaultIntro: 'Your consultation slot is confirmed. Save your meeting link and calendar details below.', ctaLabel: 'Join / View Booking', ctaPath: '/dashboard/client' },
  { key: 'owner_booking_rejected', audience: 'owner', category: 'Booking Emails', title: 'Booking Rejected', designKey: 'booking_template', prefCategory: 'bookings_messages', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Consultation slot unavailable with {consultantName}', defaultIntro: 'The requested time slot could not be accommodated. Please select another available slot.', ctaLabel: 'Reschedule Consultation', ctaPath: '/dashboard/client' },
  { key: 'owner_booking_rescheduled', audience: 'owner', category: 'Booking Emails', title: 'Booking Rescheduled', designKey: 'booking_template', prefCategory: 'bookings_messages', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Consultation Rescheduled: {bookingDate} at {startTime}', defaultIntro: 'Your consultation date or time was updated. Review the revised schedule below.', ctaLabel: 'View Updated Booking', ctaPath: '/dashboard/client' },
  { key: 'owner_booking_cancelled', audience: 'owner', category: 'Booking Emails', title: 'Booking Cancelled', designKey: 'booking_template', prefCategory: 'bookings_messages', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Consultation Cancelled ({bookingDate})', defaultIntro: 'The scheduled consultation has been cancelled.', ctaLabel: 'Book Another Time', ctaPath: '/dashboard/client' },
  { key: 'owner_meeting_24h_reminder', audience: 'owner', category: 'Booking Emails', title: 'Upcoming Meeting Reminder (24h)', designKey: 'booking_template', prefCategory: 'bookings_messages', mandatory: false, defaultTiming: '24 hours before meeting', defaultSubject: 'Reminder: Consultation tomorrow with {consultantName}', defaultIntro: 'Your consultation session starts in roughly 24 hours. Prepare your architecture notes.', ctaLabel: 'View Meeting Details', ctaPath: '/dashboard/client' },
  { key: 'owner_meeting_30m_reminder', audience: 'owner', category: 'Booking Emails', title: 'Meeting Starting Reminder (30m)', designKey: 'booking_template', prefCategory: 'bookings_messages', mandatory: false, defaultTiming: '30 minutes before meeting', defaultSubject: 'Starting in 30 mins: Consultation with {consultantName}', defaultIntro: 'Your consultation is starting shortly. Use the meeting link below to join on time.', ctaLabel: 'Join Meeting Room', ctaPath: '/dashboard/client' },
  { key: 'owner_consultation_completed', audience: 'owner', category: 'Booking Emails', title: 'Consultation Completed', designKey: 'booking_template', prefCategory: 'bookings_messages', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Consultation Completed with {consultantName}', defaultIntro: 'Your consultation session has been marked completed. Thank you for meeting on StackBridge.', ctaLabel: 'View Booking History', ctaPath: '/dashboard/client' },
  { key: 'owner_submit_review', audience: 'owner', category: 'Booking Emails', title: 'Submit Consultant Review', designKey: 'review_template', prefCategory: 'bookings_messages', mandatory: false, defaultTiming: 'After completion', defaultSubject: 'Share your rating for {consultantName}', defaultIntro: 'As a verified client, your rating on communication, technical depth, and delivery helps future teams hire confidently.', ctaLabel: 'Submit 1-5 Star Review', ctaPath: '/dashboard/client' },

  // E. Payment Emails
  { key: 'owner_project_payment_success', audience: 'owner', category: 'Payment Emails', title: 'Project Posting Payment Successful', designKey: 'payment_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately after confirmation', defaultSubject: 'Payment Successful: Featured Project Post ({currency} {amount})', defaultIntro: 'Your payment for featured project posting was verified cleanly.', ctaLabel: 'Download Invoice', ctaPath: '/dashboard/client' },
  { key: 'owner_project_payment_failed', audience: 'owner', category: 'Payment Emails', title: 'Project Posting Payment Failed', designKey: 'payment_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Payment Failed for Project Post', defaultIntro: 'We could not complete your project posting payment via the gateway. No charge was finalized.', ctaLabel: 'Retry Payment', ctaPath: '/dashboard/client' },
  { key: 'owner_consultation_payment_success', audience: 'owner', category: 'Payment Emails', title: 'Consultation Payment Successful', designKey: 'payment_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately after confirmation', defaultSubject: 'Consultation Payment Confirmed ({currency} {amount})', defaultIntro: 'Your consultation fee payment succeeded and your booking is confirmed.', ctaLabel: 'View Receipt', ctaPath: '/dashboard/client' },
  { key: 'owner_payment_receipt', audience: 'owner', category: 'Payment Emails', title: 'Payment Receipt', designKey: 'payment_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately after confirmation', defaultSubject: 'Receipt #{gatewayPaymentId} — StackBridge ({currency} {amount})', defaultIntro: 'Here is your official StackBridge transaction receipt.', ctaLabel: 'Payments & Billing', ctaPath: '/dashboard/client' },
  { key: 'owner_refund_initiated', audience: 'owner', category: 'Payment Emails', title: 'Refund Initiated', designKey: 'payment_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Refund request submitted for Payment #{paymentId}', defaultIntro: 'Your refund request has been logged for Finance Admin review.', ctaLabel: 'Track Refund Status', ctaPath: '/dashboard/client' },
  { key: 'owner_refund_completed', audience: 'owner', category: 'Payment Emails', title: 'Refund Completed', designKey: 'payment_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Refund Completed for Payment #{paymentId}', defaultIntro: 'Your refund has been approved and processed back through your payment gateway.', ctaLabel: 'View Billing History', ctaPath: '/dashboard/client' },

  // ================= 2. TECHNICAL EXPERT (47) =================
  // A. Account & Verification
  { key: 'expert_welcome', audience: 'expert', category: 'Account & Verification', title: 'Welcome to TechBridge / StackBridge', designKey: 'welcome_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Congratulations! Welcome to StackBridge Technical Experts, {name}', defaultIntro: 'Your Technical Expert profile is created. Add GitHub, LinkedIn, hourly rates, and weekly availability to unlock matching and your 30-day New Member Showcase.', ctaLabel: 'Open Expert Dashboard', ctaPath: '/dashboard/expert' },
  { key: 'expert_email_verification', audience: 'expert', category: 'Account & Verification', title: 'Email Verification', designKey: 'verification_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Verify your Technical Expert email address', defaultIntro: 'Confirm your email address so founders and platform notifications reach your inbox reliably.', ctaLabel: 'Verify Email Address', ctaPath: '/verify-email' },
  { key: 'expert_profile_incomplete', audience: 'expert', category: 'Account & Verification', title: 'Profile Completion Reminder', designKey: 'status_update_template', prefCategory: 'marketing', mandatory: false, defaultTiming: '2 days after registration', defaultSubject: 'Complete your expert profile & Calendly schedule', defaultIntro: 'Profiles with GitHub/LinkedIn verification links and weekly availability receive significantly more consultation bookings.', ctaLabel: 'Finish Profile Setup', ctaPath: '/dashboard/expert' },
  { key: 'expert_profile_submitted', audience: 'expert', category: 'Account & Verification', title: 'Profile Submitted for Verification', designKey: 'verification_template', prefCategory: 'security', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Profile submitted for StackBridge verification', defaultIntro: 'Our Verification Admin team is reviewing your credentials, GitHub, LinkedIn, and portfolio links.', ctaLabel: 'Check Verification Status', ctaPath: '/dashboard/expert' },
  { key: 'expert_profile_approved', audience: 'expert', category: 'Account & Verification', title: 'Profile Verification Approved', designKey: 'verification_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Congratulations! Your Expert Profile is Approved', defaultIntro: 'Your Technical Expert profile passed verification and your public badge is now live in the directory.', ctaLabel: 'View Expert Profile', ctaPath: '/dashboard/expert' },
  { key: 'expert_profile_rejected', audience: 'expert', category: 'Account & Verification', title: 'Profile Verification Rejected', designKey: 'verification_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Verification feedback required on your Expert Profile', defaultIntro: 'Your profile could not be verified yet. Review the administrator notes and resubmit.', ctaLabel: 'Update & Resubmit', ctaPath: '/dashboard/expert' },
  { key: 'expert_additional_info_required', audience: 'expert', category: 'Account & Verification', title: 'Additional Information Required', designKey: 'verification_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Additional verification details requested', defaultIntro: 'Our Verification Admin needs updated GitHub, LinkedIn, or portfolio documentation before approving your badge.', ctaLabel: 'Submit Requested Info', ctaPath: '/dashboard/expert' },
  { key: 'expert_profile_updated', audience: 'expert', category: 'Account & Verification', title: 'Profile Updated Confirmation', designKey: 'status_update_template', prefCategory: 'security', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Technical Expert profile updated', defaultIntro: 'Your skills, hourly rates, and public profile summary have been saved.', ctaLabel: 'Open My Profile', ctaPath: '/dashboard/expert' },
  { key: 'expert_password_reset', audience: 'expert', category: 'Account & Verification', title: 'Password Reset', designKey: 'verification_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Reset your StackBridge password', defaultIntro: 'Use the reset token below to set a new password for your Technical Expert account.', ctaLabel: 'Reset Password', ctaPath: '/signin' },
  { key: 'expert_password_changed', audience: 'expert', category: 'Account & Verification', title: 'Password Changed Alert', designKey: 'verification_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Security Alert: Your password was changed', defaultIntro: 'Your Technical Expert account password was recently updated.', ctaLabel: 'Security Settings', ctaPath: '/dashboard/expert' },

  // B. Membership Emails
  { key: 'expert_membership_activated', audience: 'expert', category: 'Membership Emails', title: 'Membership Activated', designKey: 'membership_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Membership Activated: {planName}', defaultIntro: 'Your StackBridge membership tier is active with updated lead pricing and privileges.', ctaLabel: 'View Membership & Badges', ctaPath: '/dashboard/expert' },
  { key: 'expert_membership_upgraded', audience: 'expert', category: 'Membership Emails', title: 'Membership Upgrade Successful', designKey: 'membership_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Membership Upgraded to {planName}', defaultIntro: 'Congratulations on upgrading your membership! Your new badge and benefits are active immediately.', ctaLabel: 'Explore New Benefits', ctaPath: '/dashboard/expert' },
  { key: 'expert_membership_renewed', audience: 'expert', category: 'Membership Emails', title: 'Membership Renewal Successful', designKey: 'membership_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Membership Renewed: {planName}', defaultIntro: 'Your recurring membership renewal succeeded without interruption.', ctaLabel: 'View Billing History', ctaPath: '/dashboard/expert' },
  { key: 'expert_membership_expiry_7d', audience: 'expert', category: 'Membership Emails', title: 'Membership Expiry Reminder (7d)', designKey: 'membership_template', prefCategory: 'security', mandatory: true, defaultTiming: '7 days before expiry', defaultSubject: 'Reminder: Your {planName} renews in 7 days', defaultIntro: 'Renew before expiry to keep paid benefits, direct chat access, and discounted or unlimited client leads.', ctaLabel: 'Renew Membership', ctaPath: '/dashboard/expert' },
  { key: 'expert_membership_expiry_1d', audience: 'expert', category: 'Membership Emails', title: 'Membership Expiry Warning (1d)', designKey: 'membership_template', prefCategory: 'security', mandatory: true, defaultTiming: '1 day before expiry', defaultSubject: 'Urgent: Your {planName} expires tomorrow', defaultIntro: 'Your paid membership expires within 24 hours. Without renewal, your account automatically downgrades to Free (without deactivation).', ctaLabel: 'Renew Now', ctaPath: '/dashboard/expert' },
  { key: 'expert_payment_failed', audience: 'expert', category: 'Membership Emails', title: 'Payment Failed', designKey: 'payment_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Action Required: Membership payment failed', defaultIntro: 'We could not process your membership payment. Update your payment method via Stripe or Razorpay to prevent downgrade.', ctaLabel: 'Retry Membership Payment', ctaPath: '/dashboard/expert' },
  { key: 'expert_membership_downgraded', audience: 'expert', category: 'Membership Emails', title: 'Membership Downgraded', designKey: 'membership_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately on non-payment', defaultSubject: 'Account Downgraded to Standard Member (Free)', defaultIntro: 'Because renewal payment was not completed, your plan moved to Tier 1 Free. Your profile remains active and searchable.', ctaLabel: 'Reactivate Paid Tier', ctaPath: '/dashboard/expert' },
  { key: 'expert_membership_benefits_updated', audience: 'expert', category: 'Membership Emails', title: 'Membership Benefits Updated', designKey: 'membership_template', prefCategory: 'marketing', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Updated benefits for {planName}', defaultIntro: 'Platform administrators updated the plan pricing or lead privileges for your membership tier.', ctaLabel: 'Review Plan Details', ctaPath: '/dashboard/expert' },
  { key: 'expert_tier_eligibility_reached', audience: 'expert', category: 'Membership Emails', title: 'Tier Eligibility Reached', designKey: 'membership_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Congratulations! You unlocked eligibility for Tier {unlockedTier}', defaultIntro: 'Based on your verified completed project count, you now qualify for a higher StackBridge membership tier.', ctaLabel: 'Claim Eligible Tier', ctaPath: '/dashboard/expert' },

  // C. Lead & Project Emails
  { key: 'expert_new_lead_available', audience: 'expert', category: 'Lead & Project Emails', title: 'New Lead Available', designKey: 'lead_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'New matching client lead available: {leadTitle}', defaultIntro: 'A new client requirement matches your skills in the Lead Marketplace.', ctaLabel: 'Browse Lead Marketplace', ctaPath: '/dashboard/expert' },
  { key: 'expert_new_lead_assigned', audience: 'expert', category: 'Lead & Project Emails', title: 'New Lead Assigned / Matched', designKey: 'lead_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'New Matched Lead: {leadTitle}', defaultIntro: 'A client project has been matched directly to your Technical Expert profile.', ctaLabel: 'Open My Leads', ctaPath: '/dashboard/expert' },
  { key: 'expert_lead_purchase_success', audience: 'expert', category: 'Lead & Project Emails', title: 'Lead Purchase Successful', designKey: 'payment_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Lead Unlocked Successfully: {leadTitle}', defaultIntro: 'Your lead unlock fee was processed and private client contact information is now available.', ctaLabel: 'View Unlocked Lead', ctaPath: '/dashboard/expert' },
  { key: 'expert_lead_details_unlocked', audience: 'expert', category: 'Lead & Project Emails', title: 'Lead Details Unlocked', designKey: 'lead_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Client contact details unlocked: {leadTitle}', defaultIntro: 'Full client contact details for this project inquiry are now accessible in My Leads.', ctaLabel: 'Contact Client', ctaPath: '/dashboard/expert' },
  { key: 'expert_lead_purchase_failed', audience: 'expert', category: 'Lead & Project Emails', title: 'Lead Purchase Failed', designKey: 'payment_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Lead unlock payment failed: {leadTitle}', defaultIntro: 'Your payment attempt to unlock this lead did not complete. Please try again.', ctaLabel: 'Retry Unlock', ctaPath: '/dashboard/expert' },
  { key: 'expert_new_project_posted', audience: 'expert', category: 'Lead & Project Emails', title: 'New Project Posted', designKey: 'lead_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'New project opportunity: {projectTitle}', defaultIntro: 'A company owner published a new project seeking your technical stack.', ctaLabel: 'Submit a Proposal', ctaPath: '/dashboard/expert' },
  { key: 'expert_proposal_submitted', audience: 'expert', category: 'Lead & Project Emails', title: 'Proposal Submitted', designKey: 'proposal_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Proposal submitted for {projectTitle}', defaultIntro: 'Your proposal has been delivered to the company owner for review.', ctaLabel: 'Track Proposal', ctaPath: '/dashboard/expert' },
  { key: 'expert_proposal_viewed', audience: 'expert', category: 'Lead & Project Emails', title: 'Proposal Viewed', designKey: 'proposal_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Your proposal was viewed: {projectTitle}', defaultIntro: 'The company owner opened and reviewed your submitted proposal.', ctaLabel: 'View My Proposals', ctaPath: '/dashboard/expert' },
  { key: 'expert_proposal_shortlisted', audience: 'expert', category: 'Lead & Project Emails', title: 'Proposal Shortlisted', designKey: 'proposal_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Good news: Your proposal was shortlisted ({projectTitle})', defaultIntro: 'The company owner shortlisted your proposal for final comparison.', ctaLabel: 'Open My Proposals', ctaPath: '/dashboard/expert' },
  { key: 'expert_proposal_accepted', audience: 'expert', category: 'Lead & Project Emails', title: 'Proposal Accepted', designKey: 'proposal_template', prefCategory: 'projects_leads', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Congratulations! Proposal Accepted for {projectTitle}', defaultIntro: 'The client accepted your proposal! Your active engagement is now ready in My Projects.', ctaLabel: 'Open Assigned Project', ctaPath: '/dashboard/expert' },
  { key: 'expert_proposal_rejected', audience: 'expert', category: 'Lead & Project Emails', title: 'Proposal Rejected', designKey: 'proposal_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'Proposal update: {projectTitle}', defaultIntro: 'The company owner selected another candidate for this project. Browse new leads in your dashboard.', ctaLabel: 'Browse New Projects', ctaPath: '/dashboard/expert' },
  { key: 'expert_project_assigned', audience: 'expert', category: 'Lead & Project Emails', title: 'Project Assigned', designKey: 'status_update_template', prefCategory: 'projects_leads', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'New Client Engagement Assigned: {projectTitle}', defaultIntro: 'You have been assigned to a client project. Maintain milestones and handover documentation in My Projects.', ctaLabel: 'Manage Milestones & Docs', ctaPath: '/dashboard/expert' },
  { key: 'expert_project_deadline_reminder', audience: 'expert', category: 'Lead & Project Emails', title: 'Project Deadline Reminder', designKey: 'status_update_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: '3 days before deadline', defaultSubject: 'Deadline in 3 days: {projectTitle}', defaultIntro: 'Ensure implementation documentation and handover notes are uploaded before the project deadline.', ctaLabel: 'Update Progress', ctaPath: '/dashboard/expert' },
  { key: 'expert_project_completed', audience: 'expert', category: 'Lead & Project Emails', title: 'Project Completion Confirmation', designKey: 'status_update_template', prefCategory: 'projects_leads', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Project Completed & Recorded: {projectTitle}', defaultIntro: 'Your project is marked completed and your verified project metrics have been updated.', ctaLabel: 'View Portfolio & Tier', ctaPath: '/dashboard/expert' },

  // D. Booking & Messaging
  { key: 'expert_new_consultation_request', audience: 'expert', category: 'Booking & Messaging', title: 'New Consultation Request', designKey: 'booking_template', prefCategory: 'bookings_messages', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'New Consultation Booked by {clientName}', defaultIntro: 'A company owner reserved one of your open consultation time slots.', ctaLabel: 'View Consultation Bookings', ctaPath: '/dashboard/expert' },
  { key: 'expert_booking_confirmed', audience: 'expert', category: 'Booking & Messaging', title: 'Booking Confirmed', designKey: 'booking_template', prefCategory: 'bookings_messages', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Booking Confirmed: {bookingDate} at {startTime}', defaultIntro: 'Your consultation slot with the client is confirmed. Meeting link details are below.', ctaLabel: 'Open Bookings', ctaPath: '/dashboard/expert' },
  { key: 'expert_booking_rescheduled', audience: 'expert', category: 'Booking & Messaging', title: 'Booking Rescheduled', designKey: 'booking_template', prefCategory: 'bookings_messages', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Consultation Rescheduled: {bookingDate} at {startTime}', defaultIntro: 'The scheduled date or time for this consultation changed.', ctaLabel: 'View Updated Schedule', ctaPath: '/dashboard/expert' },
  { key: 'expert_booking_cancelled', audience: 'expert', category: 'Booking & Messaging', title: 'Booking Cancelled', designKey: 'booking_template', prefCategory: 'bookings_messages', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Consultation Cancelled ({bookingDate})', defaultIntro: 'This consultation slot was cancelled and reopened on your availability calendar.', ctaLabel: 'Check Availability', ctaPath: '/dashboard/expert' },
  { key: 'expert_meeting_24h_reminder', audience: 'expert', category: 'Booking & Messaging', title: 'Upcoming Meeting Reminder (24h)', designKey: 'booking_template', prefCategory: 'bookings_messages', mandatory: false, defaultTiming: '24 hours before', defaultSubject: 'Reminder: Client consultation tomorrow at {startTime}', defaultIntro: 'You have an upcoming consultation in 24 hours.', ctaLabel: 'Review Client Brief', ctaPath: '/dashboard/expert' },
  { key: 'expert_meeting_30m_reminder', audience: 'expert', category: 'Booking & Messaging', title: 'Meeting Starting Reminder (30m)', designKey: 'booking_template', prefCategory: 'bookings_messages', mandatory: false, defaultTiming: '30 minutes before', defaultSubject: 'Starting in 30 mins: Meeting with {clientName}', defaultIntro: 'Your consultation starts in 30 minutes. Join using the room link below.', ctaLabel: 'Join Meeting', ctaPath: '/dashboard/expert' },
  { key: 'expert_new_message', audience: 'expert', category: 'Booking & Messaging', title: 'New Message Notification', designKey: 'message_template', prefCategory: 'bookings_messages', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'New message from {senderName}', defaultIntro: 'You received a new message in your StackBridge conversation.', ctaLabel: 'Reply Now', ctaPath: '/dashboard/expert' },
  { key: 'expert_review_received', audience: 'expert', category: 'Booking & Messaging', title: 'Client Review Received', designKey: 'review_template', prefCategory: 'bookings_messages', mandatory: false, defaultTiming: 'Immediately', defaultSubject: 'New {rating}/5 Client Review Received', defaultIntro: 'A verified client submitted a rating and review on your public profile.', ctaLabel: 'Read & Reply to Review', ctaPath: '/dashboard/expert' },

  // E. Earnings & Featured Listing
  { key: 'expert_lead_purchase_receipt', audience: 'expert', category: 'Earnings & Featured Listing', title: 'Lead Purchase Receipt', designKey: 'payment_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Receipt: Client Lead Purchase ({currency} {amount})', defaultIntro: 'Here is your receipt for unlocking a client lead.', ctaLabel: 'View Earnings & Payments', ctaPath: '/dashboard/expert' },
  { key: 'expert_membership_payment_receipt', audience: 'expert', category: 'Earnings & Featured Listing', title: 'Membership Payment Receipt', designKey: 'payment_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Receipt: StackBridge Membership ({currency} {amount})', defaultIntro: 'Thank you for your membership payment. Your invoice reference is attached below.', ctaLabel: 'Download Receipt', ctaPath: '/dashboard/expert' },
  { key: 'expert_featured_activated', audience: 'expert', category: 'Earnings & Featured Listing', title: 'Featured Listing Activated', designKey: 'membership_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Homepage Featured Listing Activated (+$50/mo)', defaultIntro: 'Your expert profile is now featured prominently on the StackBridge Homepage Showcase.', ctaLabel: 'View Featured Status', ctaPath: '/dashboard/expert' },
  { key: 'expert_featured_expiry_reminder', audience: 'expert', category: 'Earnings & Featured Listing', title: 'Featured Listing Expiry Reminder', designKey: 'membership_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: '7 days before expiry', defaultSubject: 'Your Homepage Featured placement expires soon', defaultIntro: 'Renew your $50/month Featured Listing or extend past your 30-day new member showcase.', ctaLabel: 'Renew Featured Spot', ctaPath: '/dashboard/expert' },
  { key: 'expert_featured_expired', audience: 'expert', category: 'Earnings & Featured Listing', title: 'Featured Listing Expired', designKey: 'membership_template', prefCategory: 'projects_leads', mandatory: false, defaultTiming: 'Immediately on expiry', defaultSubject: 'Homepage Featured Listing Ended', defaultIntro: 'Your homepage featured window has ended. Reactivate anytime for $50/month.', ctaLabel: 'Promote Profile ($50/mo)', ctaPath: '/dashboard/expert' },
  { key: 'expert_refund_processed', audience: 'expert', category: 'Earnings & Featured Listing', title: 'Refund Processed', designKey: 'payment_template', prefCategory: 'security', mandatory: true, defaultTiming: 'Immediately', defaultSubject: 'Refund Processed ({currency} {amount})', defaultIntro: 'An approved refund has been processed to your original payment method.', ctaLabel: 'View Transactions', ctaPath: '/dashboard/expert' },

  // ================= 3. ADMIN OPERATIONAL EMAILS (15) =================
  { key: 'admin_new_company_reg', audience: 'admin', category: 'Admin Operations', title: 'New Company Registration', designKey: 'admin_alert_template', prefCategory: 'admin_ops', mandatory: false, defaultTiming: 'Immediately', defaultSubject: '[Admin] New Company Owner Registered: {name}', defaultIntro: 'A new Company Owner signed up on StackBridge.', ctaLabel: 'Inspect Company Owners', ctaPath: '/admin' },
  { key: 'admin_new_expert_reg', audience: 'admin', category: 'Admin Operations', title: 'New Expert Registration', designKey: 'admin_alert_template', prefCategory: 'admin_ops', mandatory: false, defaultTiming: 'Immediately', defaultSubject: '[Admin] New Technical Expert Registered: {name}', defaultIntro: 'A new fractional CTO / technical consultant created an account and joined the 30-day showcase queue.', ctaLabel: 'Inspect Experts', ctaPath: '/admin' },
  { key: 'admin_new_verification_request', audience: 'admin', category: 'Admin Operations', title: 'New Verification Request', designKey: 'admin_alert_template', prefCategory: 'admin_ops', mandatory: true, defaultTiming: 'Immediately', defaultSubject: '[Admin] Profile Verification Needed: {name}', defaultIntro: 'An expert submitted or updated GitHub/LinkedIn verification links awaiting admin approval.', ctaLabel: 'Open Verification Queue', ctaPath: '/admin' },
  { key: 'admin_new_project_approval', audience: 'admin', category: 'Admin Operations', title: 'New Project Approval Request', designKey: 'admin_alert_template', prefCategory: 'admin_ops', mandatory: true, defaultTiming: 'Immediately', defaultSubject: '[Admin] Project Pending Approval: {projectTitle}', defaultIntro: 'A client submitted a new project post requiring moderation review.', ctaLabel: 'Review Project Queue', ctaPath: '/admin' },
  { key: 'admin_new_contact_enquiry', audience: 'admin', category: 'Admin Operations', title: 'New Contact Enquiry', designKey: 'support_template', prefCategory: 'admin_ops', mandatory: true, defaultTiming: 'Immediately', defaultSubject: '[Admin] New Contact Us Enquiry: {inquiryType}', defaultIntro: 'A visitor or user submitted a Contact Us form.', ctaLabel: 'Manage Enquiries', ctaPath: '/admin' },
  { key: 'admin_new_report_complaint', audience: 'admin', category: 'Admin Operations', title: 'New Report / Complaint', designKey: 'admin_alert_template', prefCategory: 'admin_ops', mandatory: true, defaultTiming: 'Immediately', defaultSubject: '[Admin] Moderation Report Logged', defaultIntro: 'A user flagged a message, proposal, or review for administrator moderation.', ctaLabel: 'Review Moderation Queue', ctaPath: '/admin' },
  { key: 'admin_payment_failure_alert', audience: 'admin', category: 'Admin Operations', title: 'Payment Failure Alert', designKey: 'admin_alert_template', prefCategory: 'admin_ops', mandatory: true, defaultTiming: 'Immediately', defaultSubject: '[Admin] Payment Failed Alert ({gateway})', defaultIntro: 'A Stripe or Razorpay payment transaction failed and may need reconciliation.', ctaLabel: 'Open Payment Reports', ctaPath: '/admin' },
  { key: 'admin_refund_request', audience: 'admin', category: 'Admin Operations', title: 'Refund Request', designKey: 'admin_alert_template', prefCategory: 'admin_ops', mandatory: true, defaultTiming: 'Immediately', defaultSubject: '[Admin] New Refund Request on Payment #{paymentId}', defaultIntro: 'A client or expert submitted a refund request requiring Finance Admin action.', ctaLabel: 'Process Refunds', ctaPath: '/admin' },
  { key: 'admin_failed_membership_renewal', audience: 'admin', category: 'Admin Operations', title: 'Failed Membership Renewal', designKey: 'admin_alert_template', prefCategory: 'admin_ops', mandatory: true, defaultTiming: 'Immediately', defaultSubject: '[Admin] Membership Renewal Failed / Downgraded: {name}', defaultIntro: 'An expired paid membership triggered automated downgrade to Tier 1 Free.', ctaLabel: 'View Membership Logs', ctaPath: '/admin' },
  { key: 'admin_system_error_alert', audience: 'admin', category: 'Admin Operations', title: 'System Error Alert', designKey: 'admin_alert_template', prefCategory: 'admin_ops', mandatory: true, defaultTiming: 'Immediately', defaultSubject: '[Admin] Critical System Error Alert', defaultIntro: 'An unexpected server or mailer exception occurred and requires attention.', ctaLabel: 'Inspect Audit & Logs', ctaPath: '/admin' },
  { key: 'admin_ai_chatbot_escalation', audience: 'admin', category: 'Admin Operations', title: 'AI Chatbot Escalation', designKey: 'support_template', prefCategory: 'admin_ops', mandatory: true, defaultTiming: 'Immediately', defaultSubject: '[Admin] AI Advisor Escalated to Human Support', defaultIntro: 'A user chatting with the 24/7 AI Advisor requested human support intervention.', ctaLabel: 'Open Support Queue', ctaPath: '/admin' },
  { key: 'admin_booking_dispute', audience: 'admin', category: 'Admin Operations', title: 'Booking Dispute', designKey: 'admin_alert_template', prefCategory: 'admin_ops', mandatory: true, defaultTiming: 'Immediately', defaultSubject: '[Admin] Consultation Booking Issue / Dispute (#{bookingId})', defaultIntro: 'A consultation booking was flagged for administrative mediation.', ctaLabel: 'Inspect Bookings', ctaPath: '/admin' },
  { key: 'admin_suspicious_activity_alert', audience: 'admin', category: 'Admin Operations', title: 'Suspicious Activity Alert', designKey: 'admin_alert_template', prefCategory: 'admin_ops', mandatory: true, defaultTiming: 'Immediately', defaultSubject: '[Admin] Suspicious Login / Account Alert ({email})', defaultIntro: 'Repeated failed logins or unusual device activity triggered a security alert.', ctaLabel: 'Inspect Users & Audits', ctaPath: '/admin' },
  { key: 'admin_daily_platform_summary', audience: 'admin', category: 'Admin Operations', title: 'Daily Platform Summary', designKey: 'admin_alert_template', prefCategory: 'admin_ops', mandatory: false, defaultTiming: 'Daily at configured time', defaultSubject: '[Admin] Daily Platform Summary — {date}', defaultIntro: 'Here is today’s snapshot of registrations, projects, bookings, leads, and email delivery.', ctaLabel: 'Open Admin Overview', ctaPath: '/admin' },
  { key: 'admin_weekly_revenue_report', audience: 'admin', category: 'Admin Operations', title: 'Weekly Revenue Report', designKey: 'payment_template', prefCategory: 'admin_ops', mandatory: false, defaultTiming: 'Weekly', defaultSubject: '[Admin] Weekly Revenue Summary — {date}', defaultIntro: 'Weekly financial breakdown across Stripe (USD) and Razorpay (INR) transactions.', ctaLabel: 'Open Financial Reports', ctaPath: '/admin' }
];

// Legacy key aliases mapped seamlessly to the new catalog
const LEGACY_TEMPLATE_ALIASES = {
  welcome: 'owner_welcome',
  email_verification: 'owner_email_verification',
  profile_verification_result: 'expert_profile_approved',
  membership_activated: 'expert_membership_activated',
  membership_updated: 'expert_membership_upgraded',
  renewal_reminder: 'expert_membership_expiry_7d',
  plan_expiring: 'expert_membership_expiry_7d',
  automated_downgrade: 'expert_membership_downgraded',
  membership_downgraded: 'expert_membership_downgraded',
  booking_confirmation: 'owner_booking_confirmed',
  booking_cancelled: 'owner_booking_cancelled',
  lead_matched: 'expert_new_lead_assigned',
  payment_successful: 'owner_payment_receipt',
  payment_failed: 'expert_payment_failed',
  project_update: 'owner_project_status_updated',
  password_reset: 'owner_password_reset'
};

const CATALOG_BY_KEY = new Map(EMAIL_EVENT_CATALOG.map((item) => [item.key, item]));

function interpolateText(str, data = {}) {
  return String(str || '').replace(/\{(\w+)\}/g, (_m, k) => {
    const val = data[k];
    return val !== undefined && val !== null && val !== '' ? String(val) : '';
  });
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildDetailRows(data = {}) {
  if (Array.isArray(data.details) && data.details.length) {
    return data.details.filter((d) => d && d[0] && d[1] !== undefined && d[1] !== '');
  }
  const fields = [
    ['Account Email', data.email],
    ['Role', data.role],
    ['Company', data.company],
    ['Project', data.projectTitle || data.leadTitle],
    ['Status', data.status || data.leadStatus],
    ['Plan / Tier', data.planName || (data.tier ? `Tier ${data.tier}` : '')],
    ['Client', data.clientName],
    ['Consultant', data.consultantName],
    ['Date', data.bookingDate || data.date],
    ['Time', data.startTime ? `${data.startTime}${data.endTime ? ` – ${data.endTime}` : ''}${data.timezone ? ` (${data.timezone})` : ''}` : ''],
    ['Amount', data.amount !== undefined && data.amount !== '' ? `${data.currency || 'USD'} ${data.amount}` : ''],
    ['Gateway Ref', data.gatewayPaymentId || data.gateway],
    ['Signed In At', data.loginAt],
    ['Verification Code', data.verificationCode || data.resetCode],
    ['Meeting Link', data.meetingLink],
    ['Notes / Reason', data.reason || data.notes || data.message]
  ];
  return fields.filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== '');
}

function wrapEmailLayout(title, bodyHtml, branding = {}, cta = {}) {
  const b = { ...DEFAULT_EMAIL_BRANDING, ...(branding || {}) };
  const ctaUrl = cta.url || `${b.baseUrl}${cta.path || ''}`;
  const ctaHtml = cta.label
    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:20px 0 8px;">
         <tr>
           <td style="background-color:${escapeHtml(b.accentColor)};border-radius:6px;">
             <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:11px 22px;color:#FFFFFF;font-size:13px;font-weight:700;text-decoration:none;">
               ${escapeHtml(cta.label)}
             </a>
           </td>
         </tr>
       </table>`
    : '';

  const logoBadge = b.logoUrl
    ? `<img src="${escapeHtml(b.logoUrl)}" alt="${escapeHtml(b.brandName)}" style="height:28px;width:auto;vertical-align:middle;" />`
    : `<span style="display:inline-block;background-color:${escapeHtml(b.accentColor)};color:#FFFFFF;font-size:13px;font-weight:700;padding:4px 8px;border-radius:4px;margin-right:8px;">SB</span>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F1F5F9;font-family:Arial,Helvetica,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F1F5F9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="background-color:${escapeHtml(b.headerBg)};padding:18px 28px;">
              <table width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="color:#FFFFFF;font-size:18px;font-weight:700;letter-spacing:-0.01em;">
                    ${logoBadge}
                    <span>${escapeHtml(b.brandName)} Directory</span>
                  </td>
                  <td align="right" style="color:#CBD5E1;font-size:11px;">
                    ${escapeHtml(b.tagline)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 14px 0;font-size:20px;line-height:1.3;color:#0F172A;">${escapeHtml(title)}</h1>
              ${bodyHtml}
              ${ctaHtml}
              <p style="margin:18px 0 0;font-size:12px;color:#64748B;">
                Need assistance? Reach our team at <a href="mailto:${escapeHtml(b.supportEmail)}" style="color:${escapeHtml(b.accentColor)};">${escapeHtml(b.supportEmail)}</a> or open our 24/7 AI Advisor.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#F8FAFC;border-top:1px solid #E2E8F0;padding:16px 28px;font-size:11px;color:#64748B;line-height:1.6;">
              ${escapeHtml(b.footerText)}<br />
              <a href="${escapeHtml(b.baseUrl)}/contact" style="color:#475569;text-decoration:underline;">Support & Contact</a> ·
              <a href="${escapeHtml(b.baseUrl)}/signin" style="color:#475569;text-decoration:underline;">Email Preferences</a> ·
              <a href="${escapeHtml(b.baseUrl)}/privacy" style="color:#475569;text-decoration:underline;">Privacy Policy</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function getTemplateMeta(templateKey, roleHint) {
  let resolvedKey = templateKey;
  if (templateKey === 'welcome' && roleHint === 'consultant') {
    resolvedKey = 'expert_welcome';
  } else if (templateKey === 'email_verification' && roleHint === 'consultant') {
    resolvedKey = 'expert_email_verification';
  } else if (templateKey === 'booking_confirmation' && roleHint === 'consultant') {
    resolvedKey = 'expert_booking_confirmed';
  } else if (LEGACY_TEMPLATE_ALIASES[templateKey]) {
    resolvedKey = LEGACY_TEMPLATE_ALIASES[templateKey];
  }
  return CATALOG_BY_KEY.get(resolvedKey) || null;
}

function renderEmailTemplate(templateKey, data = {}, branding = {}, override = null) {
  if (templateKey === 'signin_congrats') {
    const roleLabel = data.role === 'consultant'
      ? 'Technical Expert / Consultant'
      : data.role === 'admin'
        ? 'Platform Administrator'
        : 'Company Owner (Fractional CTO Hiring)';
    const subject = override?.subject_override
      ? interpolateText(override.subject_override, data)
      : `Congratulations ${data.name || 'Member'}! You signed in to StackBridge`;
    const intro = override?.intro_override
      ? interpolateText(override.intro_override, data)
      : `Congratulations on signing in to StackBridge Technical Consultants Directory, ${data.name || 'Member'}! Your workspace is active and synced across the platform.`;
    const design = EMAIL_TEMPLATE_DESIGNS.welcome_template;
    const rows = buildDetailRows({ ...data, role: roleLabel });
    const rowsHtml = rows.map(([k, v]) => `<strong>${escapeHtml(k)}:</strong> ${escapeHtml(v)}`).join('<br/>');
    const body = `
      <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">${escapeHtml(intro)}</p>
      <table width="100%" cellspacing="0" cellpadding="0" style="background-color:${design.badgeBg};border:1px solid ${design.badgeBorder};border-radius:6px;margin:14px 0;">
        <tr><td style="padding:14px 16px;font-size:13px;line-height:1.6;color:#0F172A;">${rowsHtml}</td></tr>
      </table>`;
    const ctaPath = data.role === 'consultant' ? '/dashboard/expert' : data.role === 'admin' ? '/admin' : '/dashboard/client';
    return {
      subject,
      html: wrapEmailLayout('Congratulations! Sign-In Confirmed', body, branding, { label: 'Open Your Dashboard', path: ctaPath }),
      designKey: 'welcome_template',
      audience: data.role === 'consultant' ? 'expert' : data.role === 'admin' ? 'admin' : 'owner'
    };
  }

  const meta = getTemplateMeta(templateKey, data.role);
  if (meta) {
    const design = EMAIL_TEMPLATE_DESIGNS[meta.designKey] || EMAIL_TEMPLATE_DESIGNS.status_update_template;
    const mergedData = { name: data.name || data.recipientName || 'Member', ...data };
    const subject = override?.subject_override
      ? interpolateText(override.subject_override, mergedData)
      : (data.subject || interpolateText(meta.defaultSubject, mergedData));
    const intro = override?.intro_override
      ? interpolateText(override.intro_override, mergedData)
      : (data.intro || meta.defaultIntro);
    const greeting = data.recipientName || data.name || 'Member';
    const rows = buildDetailRows(mergedData);
    const detailsCard = rows.length
      ? `<table width="100%" cellspacing="0" cellpadding="0" style="background-color:${design.badgeBg};border:1px solid ${design.badgeBorder};border-radius:6px;margin:14px 0;">
           <tr><td style="padding:14px 16px;font-size:13px;line-height:1.65;color:#0F172A;">
             ${rows.map(([k, v]) => `<strong>${escapeHtml(k)}:</strong> ${escapeHtml(v)}`).join('<br/>')}
           </td></tr>
         </table>`
      : '';
    const extraHtml = data.customHtml || (data.verifyUrl ? `<p style="font-size:12px;color:#475569;word-break:break-all;">Direct link: <a href="${escapeHtml(data.verifyUrl)}">${escapeHtml(data.verifyUrl)}</a></p>` : '');
    const body = `
      <p style="margin:0 0 10px;font-size:14px;color:#0F172A;">Hello ${escapeHtml(greeting)},</p>
      <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">${escapeHtml(intro)}</p>
      ${detailsCard}
      ${extraHtml}`;
    return {
      subject,
      html: wrapEmailLayout(meta.title, body, branding, {
        label: data.ctaLabel || meta.ctaLabel || design.defaultCta,
        url: data.ctaUrl || data.verifyUrl,
        path: data.ctaPath || meta.ctaPath
      }),
      designKey: meta.designKey,
      audience: meta.audience
    };
  }

  // Fallback for custom admin templates saved in email_template_overrides or ad-hoc messages
  const subject = override?.subject_override
    ? interpolateText(override.subject_override, data)
    : (data.subject || 'Platform Notification — StackBridge');
  const intro = override?.intro_override
    ? interpolateText(override.intro_override, data)
    : (data.message || data.intro || 'There is a new update on your StackBridge account.');
  const rows = buildDetailRows(data);
  const detailsCard = rows.length
    ? `<table width="100%" cellspacing="0" cellpadding="0" style="background-color:#F8FAFC;border:1px solid #CBD5E1;border-radius:6px;margin:14px 0;">
         <tr><td style="padding:14px 16px;font-size:13px;line-height:1.65;color:#0F172A;">
           ${rows.map(([k, v]) => `<strong>${escapeHtml(k)}:</strong> ${escapeHtml(v)}`).join('<br/>')}
         </td></tr>
       </table>`
    : '';
  const body = `
    <p style="margin:0 0 10px;font-size:14px;color:#0F172A;">Hello ${escapeHtml(data.recipientName || data.name || 'Member')},</p>
    <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">${escapeHtml(intro)}</p>
    ${detailsCard}`;
  return {
    subject,
    html: wrapEmailLayout(subject, body, branding, {
      label: data.ctaLabel || 'Open StackBridge',
      path: data.ctaPath || '/'
    }),
    designKey: data.designKey || 'status_update_template',
    audience: data.audience || 'owner'
  };
}

module.exports = {
  DEFAULT_EMAIL_BRANDING,
  EMAIL_TEMPLATE_DESIGNS,
  EMAIL_EVENT_CATALOG,
  getTemplateMeta,
  wrapEmailLayout,
  renderEmailTemplate
};
