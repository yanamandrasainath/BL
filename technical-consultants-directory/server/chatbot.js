const { db, parseJson, logEmail, createNotification, getAvailableSlotsForDate } = require('./db');
const { TIERS } = require('./constants');

const KNOWN_SKILLS = [
  'python', 'django', 'fastapi', 'java', 'spring boot', 'wordpress', 'woocommerce',
  'react', 'next.js', 'nextjs', 'node.js', 'nodejs', 'typescript', 'javascript',
  'aws', 'kubernetes', 'docker', 'terraform', 'kafka', 'redis', 'postgresql', 'mysql',
  'llm', 'rag', 'ai', 'mlops', 'php', 'graphql', 'e-commerce', 'ecommerce', 'architecture', 'scaling'
];

const KNOWN_LANGUAGES = ['english', 'hindi', 'telugu', 'german', 'spanish', 'french', 'japanese', 'marathi', 'malayalam'];

function extractCriteriaFromText(text) {
  const lower = String(text || '').toLowerCase();
  const matchedSkills = KNOWN_SKILLS.filter((s) => lower.includes(s));
  const matchedLanguages = KNOWN_LANGUAGES.filter((l) => lower.includes(l));

  let maxBudget = null;
  let detectedBudgetNote = null;
  const inrLakhMatch = lower.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*lakh/);
  if (inrLakhMatch) {
    const lakhs = Number(inrLakhMatch[1]);
    // Approximate project budget to sustainable hourly advisory cap for matching
    maxBudget = Math.min(250, Math.max(80, Math.round((lakhs * 100000) / (85 * 20))));
    detectedBudgetNote = `₹${lakhs} lakh project budget`;
  } else {
    const budgetMatch = lower.match(/(?:under|max|budget|up to|\$)\s*\$?\s*(\d{2,3})/);
    if (budgetMatch) {
      maxBudget = Number(budgetMatch[1]);
      detectedBudgetNote = `$${maxBudget}/hr`;
    }
  }

  const dateMatch = lower.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  const targetDate = dateMatch ? dateMatch[1] : null;

  let roleType = null;
  if (lower.includes('cto') || lower.includes('architecture')) roleType = 'Fractional CTO';
  else if (lower.includes('freelancer') || lower.includes('developer')) roleType = 'Senior Developer & Freelancer';
  else if (lower.includes('consultant')) roleType = 'Technical Consultant';

  const wantsConsultant =
    matchedSkills.length > 0 ||
    roleType !== null ||
    maxBudget !== null ||
    /\b(find|recommend|suggest|match|hire|looking for|need a|need an|expert|architect|engineer|developer|cto|build|website|guidance)\b/i.test(lower);

  return {
    matchedSkills,
    matchedLanguages,
    maxBudget,
    detectedBudgetNote,
    targetDate,
    roleType,
    wantsConsultant
  };
}

function findRankedConsultants(criteria) {
  const rows = db.prepare(`
    SELECT c.*, u.name, u.email
    FROM consultants c
    JOIN users u ON u.id = c.user_id
    WHERE c.account_status = 'active'
  `).all();

  const scored = rows.map((row) => {
    const skills = parseJson(row.skills, []);
    const subCats = parseJson(row.sub_categories, []);
    const subSubCats = parseJson(row.sub_sub_categories, []);
    const langs = parseJson(row.languages_spoken, []);
    const haystack = [
      ...skills,
      ...subCats,
      ...subSubCats,
      row.headline,
      row.bio,
      row.role_type
    ].join(' ').toLowerCase();

    let relevance = 0;
    for (const sk of criteria.matchedSkills || []) {
      if (haystack.includes(sk.toLowerCase())) relevance += 25;
    }
    for (const lg of criteria.matchedLanguages || []) {
      if (langs.some((l) => l.toLowerCase().includes(lg))) relevance += 10;
    }
    if (criteria.roleType && row.role_type === criteria.roleType) {
      relevance += 15;
    }
    if (criteria.maxBudget && row.hourly_min <= criteria.maxBudget) {
      relevance += 10;
    }

    let availableOnDate = true;
    let openSlotsCount = 0;
    if (criteria.targetDate) {
      const slots = getAvailableSlotsForDate(row, criteria.targetDate);
      openSlotsCount = slots.length;
      availableOnDate = slots.length > 0;
    }

    // Priority & plan score: Tier 4 > Tier 3 > Tier 2 > Tier 1, plus Homepage Featured boost
    const planPriority = row.tier * 20 + (row.homepage_featured ? 12 : 0) + Math.min(row.completed_projects, 30);
    const totalScore = relevance + planPriority + (availableOnDate ? 10 : -40);

    return {
      row,
      skills,
      subCats,
      langs,
      relevance,
      availableOnDate,
      openSlotsCount,
      totalScore
    };
  });

  // If skills were specified, prefer ones matching at least 1 skill; otherwise rank by plan priority
  let filtered = scored;
  if ((criteria.matchedSkills || []).length > 0) {
    const withSkillMatch = scored.filter((s) => s.relevance > 0);
    if (withSkillMatch.length > 0) filtered = withSkillMatch;
  }
  if (criteria.targetDate) {
    const withDate = filtered.filter((s) => s.availableOnDate);
    if (withDate.length > 0) filtered = withDate;
  }
  if (criteria.maxBudget) {
    const withinBudget = filtered.filter((s) => s.row.hourly_min <= criteria.maxBudget);
    if (withinBudget.length > 0) filtered = withinBudget;
  }

  filtered.sort((a, b) => b.totalScore - a.totalScore);

  return filtered.slice(0, 4).map((item) => {
    const tierMeta = TIERS[item.row.tier] || TIERS[1];
    const reasons = [
      `Tier ${item.row.tier} (${tierMeta.badgeLabel}) priority`,
      `${item.row.completed_projects} completed projects`,
      item.relevance > 0 ? `matches your architecture/skill criteria` : `active verified specialist`
    ];
    if (criteria.maxBudget && item.row.hourly_min <= criteria.maxBudget) {
      reasons.push(`fits target hourly budget ($${item.row.hourly_min}-$${item.row.hourly_max}/hr)`);
    }
    return {
      id: item.row.id,
      slug: item.row.slug,
      name: item.row.name,
      headline: item.row.headline,
      roleType: item.row.role_type,
      tier: item.row.tier,
      tierBadge: tierMeta.badgeLabel,
      homepageFeatured: Boolean(item.row.homepage_featured),
      hourlyMin: item.row.hourly_min,
      hourlyMax: item.row.hourly_max,
      consultationFee: item.row.consultation_fee,
      timezone: item.row.timezone,
      location: `${item.row.location_city}, ${item.row.location_country}`,
      skills: item.skills.slice(0, 6),
      languages: item.langs,
      completedProjects: item.row.completed_projects,
      avgRating: item.row.avg_rating,
      openSlotsCount: item.openSlotsCount,
      whyRecommended: reasons.join(' · ')
    };
  });
}

function answerPlatformFaq(text) {
  const lower = String(text || '').toLowerCase();
  if (lower.includes('tier') || lower.includes('plan') || lower.includes('membership') || lower.includes('price')) {
    return 'We have 4 membership tiers (each available in Base or +$50/mo Homepage Featured): Tier 1 Standard Member (Free, 0 completed projects, $25/lead, no direct chat), Tier 2 Verified Consultant ($49/mo, 1–5 projects, $5/lead, chat enabled), Tier 3 Premium Consultant ($99/mo, 5+ projects, $5/lead, chat enabled), and Tier 4 Exclusive Partner ($199/mo, >25 projects, $0 unlimited leads). New consultants also appear automatically in the 30-day Homepage Showcase.';
  }
  if (lower.includes('payment') || lower.includes('stripe') || lower.includes('razorpay') || lower.includes('india')) {
    return 'Checkout automatically routes based on your country: users in India pay via Razorpay (test keys supported with INR display), while users outside India pay via Stripe (test keys supported in USD).';
  }
  if (lower.includes('book') || lower.includes('schedule') || lower.includes('calendly') || lower.includes('meeting')) {
    return 'Open any consultant profile to view their live weekly schedule and book an open time slot. Upon confirmation, the system generates a meeting link and emails confirmation details to both you and the consultant.';
  }
  if (lower.includes('get matched') || lower.includes('lead')) {
    return 'You can submit your requirements via our Get Matched page (/get-matched) or right here in chat—leads generated via Get Matched or this AI Assistant are matched to prioritized consultants as free leads!';
  }
  if (lower.includes('downgrade') || lower.includes('renew') || lower.includes('expire')) {
    return 'Members receive monthly automated renewal reminders before expiration. If a paid plan is not renewed, the account is downgraded to Tier 1 (Standard Member — Free) without deactivating your profile.';
  }
  return null;
}

async function handleChatTurn({ message, user }) {
  const text = String(message || '').trim();
  const lower = text.toLowerCase();

  // Read Admin-configured AI settings
  let aiConfig = {};
  try {
    const cfgRow = db.prepare("SELECT setting_value_json FROM platform_settings WHERE setting_key = 'ai_config'").get();
    if (cfgRow) aiConfig = JSON.parse(cfgRow.setting_value_json || '{}');
  } catch {
    aiConfig = {};
  }

  // 1. Sign In / Login Intent
  if (/\b(sign\s*in|log\s*in|login|signin|authenticate|switch account)\b/i.test(lower)) {
    return {
      actionType: 'auth_signin',
      reply: user
        ? `You are currently signed in as ${user.name} (${user.email}, role: ${user.role}). You can open your dashboard, sign out, or sign in to a different account right here:`
        : 'I can sign you in right here in chat! Enter your email and password below, or switch tabs to register as a Company Owner (Hire Fractional CTO) or Technical Expert.',
      recommendedConsultants: [],
      quickPrompts: ['Open my dashboard', 'Post a project', 'Find a Python CTO under $170/hr']
    };
  }

  // 2. Sign Up / Create Account Intent
  if (/\b(sign\s*up|register|create.*account|create.*expert|create.*profile|want to hire)\b/i.test(lower)) {
    const defaultTrack = lower.includes('expert') || lower.includes('consultant') ? 'consultant' : 'client';
    return {
      actionType: 'auth_register',
      defaultTrack,
      reply: defaultTrack === 'consultant'
        ? 'I can help you create your Technical Expert Profile right here. Fill in your details below (User Name, Email, Skills, Projects Done, Experience, and Password):'
        : 'I can set up your Company Owner account right here so you can hire a Fractional CTO. Fill in your details below:',
      recommendedConsultants: [],
      quickPrompts: ['I want to sign in', 'Show onboarded projects']
    };
  }

  // 3. Post Project / Get Matched Intent
  if (/\b(post.*project|post.*need|new project|create.*project|submit.*requirement|get matched)\b/i.test(lower)) {
    return {
      actionType: 'post_project',
      reply: 'You can post your project or submit a Get Matched requirement right here. It saves directly to On Boarded Projects and notifies matching experts:',
      recommendedConsultants: [],
      quickPrompts: ['Book a consultation', 'Show onboarded projects']
    };
  }

  // 4. Book Consultation Intent
  if (/\b(book.*consult|schedule.*meeting|book.*slot|book.*cto|appointment|book a session)\b/i.test(lower)) {
    const consultants = findRankedConsultants({ matchedSkills: [], matchedLanguages: [] });
    return {
      actionType: 'book_consultation',
      reply: 'Pick a consultant, date, and open time slot below to book your consultation right from this chat (automatic Razorpay INR / Stripe USD checkout & email confirmation):',
      recommendedConsultants: consultants,
      quickPrompts: ['Show onboarded projects', 'I want to sign in']
    };
  }

  // 5. Contact Admin / Support Intent
  if (/\b(contact.*admin|contact\s*us|support|help\s*desk|report.*issue|human support)\b/i.test(lower)) {
    return {
      actionType: 'contact_support',
      reply: 'You can message StackBridge site administrators directly below—your inquiry is saved to the Admin Panel support queue:',
      recommendedConsultants: [],
      quickPrompts: ['I want to sign in', 'Explain membership tiers and lead fees']
    };
  }

  // 6. On Boarded Projects Lookup Intent
  if (/\b(on\s*boarded|open projects|active projects|browse projects|show.*projects)\b/i.test(lower)) {
    const projRows = db.prepare(`
      SELECT id, title, description, sub_category, skills, budget_min, budget_max, project_type, status
      FROM leads WHERE status NOT IN ('Draft', 'Cancelled')
      ORDER BY is_featured_post DESC, created_at DESC LIMIT 5
    `).all().map((p) => ({ ...p, skills: parseJson(p.skills, []) }));
    return {
      actionType: 'show_projects',
      reply: user?.role === 'consultant'
        ? `Here are ${projRows.length} live On Boarded Projects. You can submit a proposal directly below—it will appear in your Expert Dashboard ("My Proposals") and the Company Owner's dashboard:`
        : `Here are the ${projRows.length} latest On Boarded Projects currently live in the StackBridge database:`,
      projects: projRows,
      canSubmitProposal: user?.role === 'consultant',
      recommendedConsultants: [],
      navigationTargets: [
        { label: 'View On Boarded Projects on Home', to: '/#on-boarded-projects' },
        { label: user ? 'Open My Dashboard' : 'Sign In', to: user ? '/dashboard' : '/sign-in' }
      ]
    };
  }

  // 7. Navigation / Dashboard / Admin / Sign Out Intent
  if (/\b(dashboard|admin\s*panel|open admin|sign\s*out|logout|technical expertise|banners)\b/i.test(lower)) {
    const targets = [];
    if (lower.includes('sign out') || lower.includes('logout')) {
      targets.push({ label: 'Sign Out Now', action: 'logout' });
    }
    if (user) {
      targets.push({ label: user.role === 'admin' ? 'Open Admin Panel' : 'Open My Dashboard', to: user.role === 'admin' ? '/admin' : '/dashboard' });
    } else {
      targets.push({ label: 'Sign In / Create Account', to: '/sign-in' });
    }
    targets.push({ label: 'Tier 4 Technical Expertise (Home)', to: '/#technical-expertise' });
    targets.push({ label: 'On Boarded Projects (Home)', to: '/#on-boarded-projects' });
    if (!user || user.role === 'admin') {
      targets.push({ label: 'Admin Panel (/admin)', to: '/admin' });
    }
    return {
      actionType: 'navigate',
      reply: 'Here are direct quick-navigation controls for the sections you requested:',
      navigationTargets: targets,
      recommendedConsultants: [],
      quickPrompts: ['I want to sign in', 'Find a Python CTO under $170/hr']
    };
  }

  const criteria = extractCriteriaFromText(text);
  const faqReply = !criteria.wantsConsultant ? answerPlatformFaq(text) : null;

  if (faqReply) {
    return {
      reply: faqReply,
      needsDiscovery: false,
      recommendedConsultants: [],
      quickPrompts: [
        'I want to sign in',
        'Find a Python / FastAPI Fractional CTO under $170/hr',
        'Post a project',
        'Book a consultation'
      ]
    };
  }

  if (criteria.wantsConsultant) {
    const missingDetails = [];
    if (criteria.matchedSkills.length === 0) missingDetails.push('primary programming stack (e.g., Python, Java, WordPress, React, AWS)');
    if (!criteria.maxBudget) missingDetails.push('hourly budget range (e.g., under $150/hr)');

    const recommended = findRankedConsultants(criteria);

    let reply = '';
    if (process.env.ANTHROPIC_API_KEY) {
      try {
        const resp = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-api-key': process.env.ANTHROPIC_API_KEY,
            'anthropic-version': '2023-06-01'
          },
          body: JSON.stringify({
            model: 'claude-3-5-haiku-latest',
            max_tokens: 260,
            system: aiConfig.systemInstructions || 'You are the 24/7 StackBridge Technical Consultants Directory Assistant. Be direct, clear, and concise (no slogans). Summarize the matched consultants below and invite the user to select one or more consultants to create a direct lead.',
            messages: [
              {
                role: 'user',
                content: `User query: "${text}"\nMissing info: ${missingDetails.join(', ') || 'none'}\nMatched consultants from DB: ${JSON.stringify(recommended.map((c) => ({ name: c.name, role: c.roleType, tier: c.tierBadge, rate: `$${c.hourlyMin}-$${c.hourlyMax}/hr`, skills: c.skills })))}`
              }
            ]
          })
        });
        if (resp.ok) {
          const json = await resp.json();
          reply = json.content?.[0]?.text || '';
        }
      } catch {
        // Fall through cleanly to deterministic assistant response
      }
    }

    if (!reply) {
      if (criteria.matchedSkills.length === 0 && !criteria.roleType) {
        reply = `I can match you with verified consultants ranked by tier, completed projects, and schedule availability. To narrow this down, what ${missingDetails.join(' and ')} are you targeting? Here are our highest-priority active consultants right now—you can select any of them below to create a direct lead:`;
      } else {
        const filtersUsed = [
          criteria.matchedSkills.length ? `stack (${criteria.matchedSkills.join(', ')})` : null,
          criteria.roleType ? `role (${criteria.roleType})` : null,
          criteria.maxBudget ? `budget <= $${criteria.maxBudget}/hr` : null,
          criteria.targetDate ? `available on ${criteria.targetDate}` : null
        ].filter(Boolean).join(', ');

        reply = `Here are top consultants matched for ${filtersUsed || 'your criteria'}, prioritized by membership tier, verification, and completed projects.${
          missingDetails.length ? ` (Tip: let me know your ${missingDetails.join(' and ')} to refine further.)` : ''
        } Select one or more consultants below and click "Send Lead to Selected" so I can create and route a lead on your behalf.`;
      }
    }

    return {
      reply,
      needsDiscovery: missingDetails.length > 0,
      recommendedConsultants: recommended,
      extractedCriteria: criteria,
      suggestedEmail: user?.email || '',
      suggestedName: user?.name || ''
    };
  }

  return {
    reply: aiConfig.welcomeMessage || 'I am the StackBridge AI Advisor with full access across the website. Ask me to sign you in, create a client or expert profile, post a project, book a consultation, view onboarded projects, contact admin support, or find ranked Fractional CTOs.',
    needsDiscovery: true,
    recommendedConsultants: [],
    quickPrompts: [
      'I want to sign in',
      'Create technical expert profile',
      'Find a Python & AWS Fractional CTO under $170/hr',
      'Post a project',
      'Book a consultation',
      'Show onboarded projects'
    ]
  };
}

function createLeadFromChatbot({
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
  companyName = '',
  clientUserId = null
}) {
  const now = new Date().toISOString();
  const leadStmt = db.prepare(`
    INSERT INTO leads (
      source, client_user_id, title, description, main_category, sub_category,
      skills, budget_min, budget_max, preferred_timezone, target_date,
      contact_name, contact_email, contact_phone, company_name,
      is_featured_post, free_for_matched, status, created_at
    ) VALUES ('ai_chatbot', ?, ?, ?, 'Consultants', ?, ?, ?, ?, ?, ?, ?, ?, '', ?, 0, 0, 'matched', ?)
  `);

  const leadInfo = leadStmt.run(
    clientUserId,
    title || 'AI Assistant Matched Technical Consultation',
    description || 'Project inquiry generated via 24/7 AI Support Chatbot.',
    skills[0] || 'Python',
    JSON.stringify(skills),
    Number(budgetMin) || 60,
    Number(budgetMax) || 160,
    preferredTimezone || 'America/New_York',
    targetDate || '',
    contactName,
    contactEmail,
    companyName || '',
    now
  );

  const leadId = leadInfo.lastInsertRowid;
  // Respect membership restrictions: only Tier 4 receives unlimited unlocked leads; others unlock per plan fee ($5 or $25).
  const matchStmt = db.prepare(`
    INSERT OR IGNORE INTO lead_matches (lead_id, consultant_id, match_source, unlocked, fee_paid, created_at)
    VALUES (?, ?, 'ai_chatbot', ?, 0, ?)
  `);

  const matchedConsultants = [];
  for (const cid of consultantIds) {
    const row = db.prepare(`
      SELECT c.id, c.slug, c.tier, u.name, u.email
      FROM consultants c JOIN users u ON u.id = c.user_id
      WHERE c.id = ?
    `).get(Number(cid));
    if (!row) continue;
    matchStmt.run(leadId, row.id, row.tier === 4 ? 1 : 0, now);
    logEmail(row.email, row.name, 'lead_matched', {
      consultantName: row.name,
      leadTitle: title || 'AI Assistant Matched Technical Consultation',
      sourceLabel: 'AI Consultant Assistant',
      skills,
      budgetMin,
      budgetMax,
      isFree: row.tier === 4
    });
    matchedConsultants.push({ id: row.id, name: row.name, slug: row.slug });
  }

  if (clientUserId) {
    createNotification(
      clientUserId,
      'lead_matched',
      'AI Assistant Lead Created',
      `Your inquiry "${title || 'Technical Consultation'}" was matched to ${matchedConsultants.length} prioritized consultant(s).`
    );
  }

  return {
    leadId: Number(leadId),
    matchedConsultants
  };
}

module.exports = {
  handleChatTurn,
  createLeadFromChatbot
};
