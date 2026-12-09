const bcrypt = require('bcryptjs');
const { db, logEmail, recalculateConsultantRating } = require('./db');

function daysAgoIso(days) {
  return new Date(Date.now() - days * 86400 * 1000).toISOString();
}

function daysFromNowIso(days) {
  return new Date(Date.now() + days * 86400 * 1000).toISOString();
}

function makeSchedule({ mon = true, tue = true, wed = true, thu = true, fri = true, sat = false, sun = false, start = '09:00', end = '17:00', slotMinutes = 45 } = {}) {
  return JSON.stringify({
    slotMinutes,
    mon: { enabled: mon, start, end },
    tue: { enabled: tue, start, end },
    wed: { enabled: wed, start, end },
    thu: { enabled: thu, start, end },
    fri: { enabled: fri, start, end },
    sat: { enabled: sat, start: '10:00', end: '14:00' },
    sun: { enabled: sun, start: '10:00', end: '14:00' }
  });
}

function seedDatabaseIfEmpty() {
  const existing = db.prepare('SELECT COUNT(*) AS cnt FROM users').get();
  if (existing.cnt > 0) return;

  const passwordHash = bcrypt.hashSync('DemoPassword123!', 10);

  const insertUser = db.prepare(`
    INSERT INTO users (email, password_hash, name, role, country, timezone, company, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const adminId = insertUser.run('admin@stackbridge.io', passwordHash, 'Sarah Jenkins', 'admin', 'US', 'America/New_York', 'StackBridge Ops', daysAgoIso(180)).lastInsertRowid;
  const clientUsId = insertUser.run('client.us@acmesaas.io', passwordHash, 'Maya Lin', 'client', 'US', 'America/New_York', 'Acme SaaS Corp', daysAgoIso(60)).lastInsertRowid;
  const clientInId = insertUser.run('client.in@finscale.in', passwordHash, 'Rohan Kapoor', 'client', 'IN', 'Asia/Kolkata', 'FinScale Payments', daysAgoIso(45)).lastInsertRowid;

  const consultantSeeds = [
    {
      email: 'arjun.mehta@stackbridge.io',
      name: 'Arjun Mehta',
      country: 'IN',
      timezone: 'Asia/Kolkata',
      city: 'Bengaluru',
      slug: 'arjun-mehta',
      headline: 'Fractional CTO for High-Concurrency Fintech & AI Platforms',
      roleType: 'Fractional CTO',
      bio: '14 years scaling payment rails and multi-tenant SaaS architectures. Helps SMB founders audit AI-generated codebases, stabilize database bottlenecks, and implement clean handoff documentation.',
      docStandards: 'Maintains RFC Architecture Decision Records (ADRs), OpenAPI 3.1 specs, Terraform runbooks, and structured 2-week onboarding playbooks.',
      subCategories: ['Python', 'Cloud & DevOps', 'AI & Data Engineering'],
      subSubCategories: ['FastAPI', 'AWS Architecture', 'RAG & Vector Search'],
      skills: ['Python', 'FastAPI', 'PostgreSQL', 'AWS', 'Kubernetes', 'Redis', 'LLM Integration'],
      languages: ['English', 'Hindi'],
      hourlyMin: 110,
      hourlyMax: 165,
      consultationFee: 85,
      github: 'https://github.com/arjunmehta-arch',
      linkedin: 'https://linkedin.com/in/arjunmehta-cto',
      completedProjects: 34,
      tier: 4,
      planCode: 'tier4_featured',
      homepageFeatured: 1,
      subscriptionStatus: 'active',
      registeredDaysAgo: 120,
      expiresInDays: 22,
      initials: 'AM',
      schedule: makeSchedule({ sat: true, start: '09:30', end: '18:30', slotMinutes: 45 })
    },
    {
      email: 'elena.rostova@stackbridge.io',
      name: 'Elena Rostova',
      country: 'DE',
      timezone: 'Europe/Berlin',
      city: 'Berlin',
      slug: 'elena-rostova',
      headline: 'Principal Java & Distributed Systems Architect',
      roleType: 'Fractional CTO',
      bio: 'Guides engineering teams through legacy-to-microservices migrations and high-throughput JVM performance tuning without unnecessary framework bloat.',
      docStandards: 'Produces C4 architecture diagrams, sequence specifications, SLA runbooks, and zero-downtime migration checklists.',
      subCategories: ['Java', 'Cloud & DevOps'],
      subSubCategories: ['Spring Boot', 'Microservices', 'Kubernetes'],
      skills: ['Java', 'Spring Boot', 'Kafka', 'PostgreSQL', 'Kubernetes', 'Docker'],
      languages: ['English', 'German'],
      hourlyMin: 130,
      hourlyMax: 195,
      consultationFee: 110,
      github: 'https://github.com/erostova-jvm',
      linkedin: 'https://linkedin.com/in/elenarostova',
      completedProjects: 29,
      tier: 4,
      planCode: 'tier4_standard',
      homepageFeatured: 0,
      subscriptionStatus: 'active',
      registeredDaysAgo: 95,
      expiresInDays: 18,
      initials: 'ER',
      schedule: makeSchedule({ start: '08:30', end: '16:30', slotMinutes: 60 })
    },
    {
      email: 'marcus.vance@stackbridge.io',
      name: 'Marcus Vance',
      country: 'US',
      timezone: 'America/New_York',
      city: 'Austin',
      slug: 'marcus-vance',
      headline: 'Technical Consultant for React, Next.js & AI Codebase Audits',
      roleType: 'Technical Consultant',
      bio: 'Specializes in turning fragile AI-scaffolded prototypes into production-grade web platforms with strict TypeScript contracts, automated tests, and predictable CI/CD.',
      docStandards: 'Delivers component boundary docs, schema ERDs, CI/CD workflow specs, and offboarding video + markdown guides.',
      subCategories: ['JavaScript & TypeScript', 'AI & Data Engineering'],
      subSubCategories: ['React & Next.js', 'Node.js APIs', 'LLM Integration'],
      skills: ['TypeScript', 'React', 'Next.js', 'Node.js', 'PostgreSQL', 'Playwright'],
      languages: ['English', 'Spanish'],
      hourlyMin: 95,
      hourlyMax: 145,
      consultationFee: 75,
      github: 'https://github.com/mvance-ts',
      linkedin: 'https://linkedin.com/in/marcusvance',
      completedProjects: 14,
      tier: 3,
      planCode: 'tier3_featured',
      homepageFeatured: 1,
      subscriptionStatus: 'active',
      registeredDaysAgo: 70,
      expiresInDays: 3, // Triggers renewal reminder testing!
      initials: 'MV',
      schedule: makeSchedule({ start: '09:00', end: '17:00', slotMinutes: 45 })
    },
    {
      email: 'priya.nair@stackbridge.io',
      name: 'Priya Nair',
      country: 'IN',
      timezone: 'Asia/Kolkata',
      city: 'Mumbai',
      slug: 'priya-nair',
      headline: 'Python, Django & Data Pipeline Specialist',
      roleType: 'Senior Developer & Freelancer',
      bio: 'Designs reliable ETL pipelines, Django SaaS backends, and multi-region analytics APIs for B2B startups.',
      docStandards: 'Includes dbt lineage docs, Django model dictionaries, and automated pytest regression suites.',
      subCategories: ['Python', 'AI & Data Engineering'],
      subSubCategories: ['Django', 'Data Pipelines', 'MLOps'],
      skills: ['Python', 'Django', 'FastAPI', 'Airflow', 'PostgreSQL', 'AWS'],
      languages: ['English', 'Hindi', 'Malayalam'],
      hourlyMin: 70,
      hourlyMax: 110,
      consultationFee: 50,
      github: 'https://github.com/priyanair-py',
      linkedin: 'https://linkedin.com/in/priyanair-data',
      completedProjects: 9,
      tier: 3,
      planCode: 'tier3_standard',
      homepageFeatured: 0,
      subscriptionStatus: 'active',
      registeredDaysAgo: 12, // Within 30-day automatic homepage showcase
      expiresInDays: 19,
      initials: 'PN',
      schedule: makeSchedule({ mon: true, tue: true, wed: true, thu: true, fri: true, sat: true, start: '10:00', end: '19:00', slotMinutes: 45 })
    },
    {
      email: 'david.okafor@stackbridge.io',
      name: 'David Okafor',
      country: 'GB',
      timezone: 'Europe/London',
      city: 'London',
      slug: 'david-okafor',
      headline: 'WordPress Enterprise & WooCommerce Scale Consultant',
      roleType: 'Technical Consultant',
      bio: 'Re-architects slow WordPress & WooCommerce platforms into cache-optimized, headless or custom-plugin architectures capable of handling flash-sale traffic.',
      docStandards: 'Supplies hook/filter inventories, WP-CLI deployment playbooks, and WooCommerce database indexing reports.',
      subCategories: ['WordPress', 'JavaScript & TypeScript'],
      subSubCategories: ['WooCommerce', 'Custom Plugins', 'Headless WordPress'],
      skills: ['WordPress', 'PHP', 'WooCommerce', 'React', 'MySQL', 'Redis'],
      languages: ['English', 'French'],
      hourlyMin: 80,
      hourlyMax: 125,
      consultationFee: 60,
      github: 'https://github.com/dokafor-wp',
      linkedin: 'https://linkedin.com/in/davidokafor-wp',
      completedProjects: 7,
      tier: 3,
      planCode: 'tier3_standard',
      homepageFeatured: 0,
      subscriptionStatus: 'active',
      registeredDaysAgo: 45,
      expiresInDays: -2, // Expired yesterday -> ready to test Automated Downgrade!
      initials: 'DO',
      schedule: makeSchedule({ start: '09:00', end: '17:30', slotMinutes: 30 })
    },
    {
      email: 'claire.dubois@stackbridge.io',
      name: 'Claire Dubois',
      country: 'CA',
      timezone: 'America/Toronto',
      city: 'Toronto',
      slug: 'claire-dubois',
      headline: 'Cloud Infrastructure & Kubernetes Migration Consultant',
      roleType: 'Technical Consultant',
      bio: 'Helps growing SaaS products migrate from single-VM deployments to resilient AWS ECS/EKS infrastructure with strict cost controls.',
      docStandards: 'Delivers Terraform state documentation, incident response runbooks, and cost-attribution dashboards.',
      subCategories: ['Cloud & DevOps', 'Python'],
      subSubCategories: ['Kubernetes', 'AWS Architecture', 'CI/CD & Observability'],
      skills: ['AWS', 'Kubernetes', 'Terraform', 'Docker', 'Python', 'Prometheus'],
      languages: ['English', 'French'],
      hourlyMin: 95,
      hourlyMax: 140,
      consultationFee: 70,
      github: 'https://github.com/cdubois-cloud',
      linkedin: 'https://linkedin.com/in/clairedubois',
      completedProjects: 4,
      tier: 2,
      planCode: 'tier2_standard',
      homepageFeatured: 0,
      subscriptionStatus: 'active',
      registeredDaysAgo: 8, // Within 30-day automatic homepage showcase
      expiresInDays: 22,
      initials: 'CD',
      schedule: makeSchedule({ start: '09:00', end: '16:00', slotMinutes: 45 })
    },
    {
      email: 'kenji.takahashi@stackbridge.io',
      name: 'Kenji Takahashi',
      country: 'JP',
      timezone: 'Asia/Tokyo',
      city: 'Tokyo',
      slug: 'kenji-takahashi',
      headline: 'Senior Java & High-Throughput API Engineer',
      roleType: 'Senior Developer & Freelancer',
      bio: 'Focuses on low-latency Java microservices, JVM profiling, and cross-border e-commerce order engines.',
      docStandards: 'Maintains JMH benchmark reports, contract tests, and clear service boundary specs.',
      subCategories: ['Java', 'Cloud & DevOps'],
      subSubCategories: ['JVM Performance', 'Spring Boot', 'CI/CD & Observability'],
      skills: ['Java', 'Spring Boot', 'gRPC', 'Redis', 'PostgreSQL'],
      languages: ['English', 'Japanese'],
      hourlyMin: 85,
      hourlyMax: 130,
      consultationFee: 65,
      github: 'https://github.com/ktakahashi-jvm',
      linkedin: 'https://linkedin.com/in/kenjitakahashi',
      completedProjects: 3,
      tier: 2,
      planCode: 'tier2_featured',
      homepageFeatured: 1,
      subscriptionStatus: 'active',
      registeredDaysAgo: 55,
      expiresInDays: 14,
      initials: 'KT',
      schedule: makeSchedule({ start: '10:00', end: '18:00', slotMinutes: 45 })
    },
    {
      email: 'sofia.mendoza@stackbridge.io',
      name: 'Sofia Mendoza',
      country: 'US',
      timezone: 'America/Los_Angeles',
      city: 'San Diego',
      slug: 'sofia-mendoza',
      headline: 'Full-Stack TypeScript & Legacy Pivot Specialist',
      roleType: 'Senior Developer & Freelancer',
      bio: 'Works with SMB teams pivoting monolithic apps to modular Node.js and React platforms while preserving active customer workflows.',
      docStandards: 'Provides database migration scripts, API contract changelogs, and developer onboarding checklists.',
      subCategories: ['JavaScript & TypeScript', 'WordPress'],
      subSubCategories: ['System Migrations', 'Node.js APIs', 'Headless WordPress'],
      skills: ['TypeScript', 'Node.js', 'React', 'GraphQL', 'WordPress'],
      languages: ['English', 'Spanish'],
      hourlyMin: 75,
      hourlyMax: 115,
      consultationFee: 55,
      github: 'https://github.com/smendoza-dev',
      linkedin: 'https://linkedin.com/in/sofiamendoza',
      completedProjects: 2,
      tier: 2,
      planCode: 'tier2_standard',
      homepageFeatured: 0,
      subscriptionStatus: 'active',
      registeredDaysAgo: 5, // Within 30-day automatic homepage showcase
      expiresInDays: 25,
      initials: 'SM',
      schedule: makeSchedule({ tue: true, wed: true, thu: true, fri: true, mon: false, start: '09:00', end: '17:00', slotMinutes: 45 })
    },
    {
      email: 'vikram.joshi@stackbridge.io',
      name: 'Vikram Joshi',
      country: 'IN',
      timezone: 'Asia/Kolkata',
      city: 'Pune',
      slug: 'vikram-joshi',
      headline: 'WordPress Custom Plugin & Performance Engineer',
      roleType: 'Senior Developer & Freelancer',
      bio: 'Builds custom WordPress plugins, payment integrations, and membership workflows with clean security auditing.',
      docStandards: 'Documents all custom post types, hooks, and admin operational guides.',
      subCategories: ['WordPress'],
      subSubCategories: ['Custom Plugins', 'WooCommerce'],
      skills: ['WordPress', 'PHP', 'JavaScript', 'MySQL', 'REST APIs'],
      languages: ['English', 'Hindi', 'Marathi'],
      hourlyMin: 45,
      hourlyMax: 75,
      consultationFee: 35,
      github: 'https://github.com/vjoshi-wp',
      linkedin: 'https://linkedin.com/in/vikramjoshi-wp',
      completedProjects: 0,
      tier: 1,
      planCode: 'tier1_standard',
      homepageFeatured: 0,
      subscriptionStatus: 'active',
      registeredDaysAgo: 3, // Newly registered -> shown in Homepage 30-day showcase!
      expiresInDays: null,
      initials: 'VJ',
      schedule: makeSchedule({ start: '10:00', end: '18:00', slotMinutes: 30 })
    },
    {
      email: 'lucas.bernard@stackbridge.io',
      name: 'Lucas Bernard',
      country: 'FR',
      timezone: 'Europe/Paris',
      city: 'Lyon',
      slug: 'lucas-bernard',
      headline: 'Python & RAG Search Architecture Consultant',
      roleType: 'Technical Consultant',
      bio: 'Helps SaaS products integrate retrieval-augmented generation and evaluation pipelines cleanly without vendor lock-in.',
      docStandards: 'Delivers prompt evaluation benchmarks, vector schema specs, and data privacy matrices.',
      subCategories: ['AI & Data Engineering', 'Python'],
      subSubCategories: ['RAG & Vector Search', 'FastAPI', 'LLM Integration'],
      skills: ['Python', 'FastAPI', 'pgvector', 'Anthropic API', 'Docker'],
      languages: ['English', 'French'],
      hourlyMin: 90,
      hourlyMax: 135,
      consultationFee: 65,
      github: 'https://github.com/lbernard-ai',
      linkedin: 'https://linkedin.com/in/lucasbernard-ai',
      completedProjects: 0,
      tier: 1,
      planCode: 'tier1_standard',
      homepageFeatured: 0,
      subscriptionStatus: 'active',
      registeredDaysAgo: 18, // Newly registered -> shown in Homepage 30-day showcase!
      expiresInDays: null,
      initials: 'LB',
      schedule: makeSchedule({ start: '09:00', end: '17:00', slotMinutes: 45 })
    }
  ];

  const insertConsultant = db.prepare(`
    INSERT INTO consultants (
      user_id, slug, headline, role_type, bio, documentation_standards,
      main_category, sub_categories, sub_sub_categories, skills, languages_spoken,
      location_city, location_country, timezone, hourly_min, hourly_max, consultation_fee,
      github_url, linkedin_url, profile_verified, completed_projects, tier, plan_code,
      homepage_featured, subscription_status, account_status, subscription_expires_at,
      registered_at, weekly_schedule, avatar_initials
    ) VALUES (?, ?, ?, ?, ?, ?, 'Consultants', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)
  `);

  const consultantIds = {};
  const consultantUsers = {};

  for (const c of consultantSeeds) {
    const uid = insertUser.run(c.email, passwordHash, c.name, 'consultant', c.country, c.timezone, '', daysAgoIso(c.registeredDaysAgo)).lastInsertRowid;
    const cid = insertConsultant.run(
      uid,
      c.slug,
      c.headline,
      c.roleType,
      c.bio,
      c.docStandards,
      JSON.stringify(c.subCategories),
      JSON.stringify(c.subSubCategories),
      JSON.stringify(c.skills),
      JSON.stringify(c.languages),
      c.city,
      c.country,
      c.timezone,
      c.hourlyMin,
      c.hourlyMax,
      c.consultationFee,
      c.github,
      c.linkedin,
      c.completedProjects,
      c.tier,
      c.planCode,
      c.homepageFeatured,
      c.subscriptionStatus,
      c.expiresInDays !== null ? daysFromNowIso(c.expiresInDays) : null,
      daysAgoIso(c.registeredDaysAgo),
      c.schedule,
      c.initials
    ).lastInsertRowid;

    consultantIds[c.slug] = cid;
    consultantUsers[c.slug] = { id: uid, name: c.name, email: c.email };
  }

  // Portfolios
  const insertPortfolio = db.prepare(`
    INSERT INTO portfolios (consultant_id, title, client_type, tech_stack, summary, architecture_outcome, project_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertPortfolio.run(
    consultantIds['arjun-mehta'],
    'Multi-Tenant Ledger & Payment Gateway Refactor',
    'Series A Fintech (120k MAU)',
    JSON.stringify(['Python', 'FastAPI', 'PostgreSQL', 'Redis', 'AWS']),
    'Replaced fragile AI-generated REST handlers with idempotent ledger pipelines, connection pooling, and automated failover.',
    'Reduced p99 checkout latency from 1.4s to 110ms and handed over 18 documented ADRs to the internal 6-engineer team.',
    'https://github.com/arjunmehta-arch/ledger-blueprint',
    daysAgoIso(40)
  );
  insertPortfolio.run(
    consultantIds['arjun-mehta'],
    'RAG Knowledge Platform with Strict Audit Logging',
    'B2B Compliance SaaS',
    JSON.stringify(['Python', 'pgvector', 'Anthropic API', 'Docker']),
    'Designed tenant-isolated vector indexing and citation verification for regulated legal documents.',
    'Passed SOC 2 technical audit with zero findings and documented full offboarding runbooks.',
    'https://github.com/arjunmehta-arch/rag-audit-kit',
    daysAgoIso(20)
  );
  insertPortfolio.run(
    consultantIds['elena-rostova'],
    'Monolith to Event-Driven Spring Boot Migration',
    'European Logistics SMB',
    JSON.stringify(['Java', 'Spring Boot', 'Kafka', 'Kubernetes']),
    'Extracted order tracking and customs billing from a 9-year-old Java monolith into fault-tolerant microservices.',
    'Handled 8x peak holiday traffic with zero downtime during cutover.',
    'https://github.com/erostova-jvm/event-bridge-demo',
    daysAgoIso(35)
  );
  insertPortfolio.run(
    consultantIds['marcus-vance'],
    'AI Prototype Stabilization & TypeScript Hardening',
    'Healthcare Scheduling Startup',
    JSON.stringify(['TypeScript', 'Next.js', 'Node.js', 'Playwright']),
    'Audited an AI-built MVP, resolved 14 auth/race-condition bugs, and added end-to-end test coverage.',
    'Enabled safe launch to 45 clinics with a documented component & API guide.',
    'https://github.com/mvance-ts/next-hardening',
    daysAgoIso(15)
  );
  insertPortfolio.run(
    consultantIds['david-okafor'],
    'High-Traffic WooCommerce Checkout Optimization',
    'Direct-to-Consumer Retail Brand',
    JSON.stringify(['WordPress', 'WooCommerce', 'Redis', 'MySQL']),
    'Eliminated database lock contention on inventory tables during seasonal flash sales.',
    'Sustained 2,400 concurrent checkout sessions with sub-second response times.',
    'https://github.com/dokafor-wp/woo-scale-kit',
    daysAgoIso(12)
  );

  // Reviews
  const insertReview = db.prepare(`
    INSERT INTO reviews (consultant_id, client_user_id, client_name, company_name, rating, comment, verified, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 1, ?)
  `);
  insertReview.run(consultantIds['arjun-mehta'], clientUsId, 'Maya Lin', 'Acme SaaS Corp', 5, 'Arjun audited our AI-built backend in 10 days, fixed critical database bottlenecks, and left documentation our new hires used on day one.', daysAgoIso(25));
  insertReview.run(consultantIds['arjun-mehta'], clientInId, 'Rohan Kapoor', 'FinScale Payments', 5, 'Clear architectural reasoning and zero vendor hype. Our AWS bill dropped 32% after his queue redesign.', daysAgoIso(14));
  insertReview.run(consultantIds['elena-rostova'], clientUsId, 'Maya Lin', 'Acme SaaS Corp', 5, 'Methodical migration plan. Every sprint ended with verified architecture diagrams and clean handoff notes.', daysAgoIso(30));
  insertReview.run(consultantIds['marcus-vance'], clientUsId, 'Maya Lin', 'Acme SaaS Corp', 5, 'Turned our prototype into a production-ready Next.js app without pushing a full rewrite.', daysAgoIso(10));
  insertReview.run(consultantIds['priya-nair'], clientInId, 'Rohan Kapoor', 'FinScale Payments', 4, 'Strong Django and ETL pipeline delivery with thorough pytest coverage.', daysAgoIso(6));

  for (const cid of Object.values(consultantIds)) {
    recalculateConsultantRating(cid);
  }

  // Client Project Posts & Get Matched Leads
  const insertLead = db.prepare(`
    INSERT INTO leads (
      source, client_user_id, title, description, main_category, sub_category,
      skills, budget_min, budget_max, preferred_timezone, target_date,
      contact_name, contact_email, contact_phone, company_name,
      is_featured_post, free_for_matched, status, created_at
    ) VALUES (?, ?, ?, ?, 'Consultants', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)
  `);

  const targetDateSoon = daysFromNowIso(4).slice(0, 10);
  const lead1Id = insertLead.run(
    'project_post',
    clientUsId,
    'Audit AI-Generated Python/FastAPI Backend & Prepare Handoff Docs',
    'We built 85% of our B2B analytics platform with AI coding assistants. Looking for a Fractional CTO or Senior Consultant to review security, database indexing, and author developer onboarding docs before hiring two full-time engineers.',
    'Python',
    JSON.stringify(['Python', 'FastAPI', 'PostgreSQL', 'AWS']),
    100,
    160,
    'America/New_York',
    targetDateSoon,
    'Maya Lin',
    'maya.lin@acmesaas.io',
    '+1-512-555-0194',
    'Acme SaaS Corp',
    1,
    0,
    daysAgoIso(2)
  ).lastInsertRowid;

  const lead2Id = insertLead.run(
    'project_post',
    clientInId,
    'Scale WooCommerce & Custom WordPress Membership Portal',
    'Experiencing database CPU spikes during webinar registrations (3,000+ concurrent visitors). Need an unbiased consultant to optimize queries, object caching, and checkout stability.',
    'WordPress',
    JSON.stringify(['WordPress', 'WooCommerce', 'MySQL', 'Redis']),
    65,
    115,
    'Asia/Kolkata',
    targetDateSoon,
    'Rohan Kapoor',
    'rohan.kapoor@finscale.in',
    '+91-98200-55110',
    'FinScale Payments',
    0,
    0,
    daysAgoIso(1)
  ).lastInsertRowid;

  const lead3Id = insertLead.run(
    'get_matched',
    clientUsId,
    'Legacy Java Monolith Pivot to Event-Driven Microservices',
    'Submitted via Get Matched tool: Need fractional architectural oversight for splitting billing and reporting modules into Spring Boot services over 8 weeks.',
    'Java',
    JSON.stringify(['Java', 'Spring Boot', 'Kafka', 'Kubernetes']),
    120,
    185,
    'Europe/Berlin',
    targetDateSoon,
    'Maya Lin',
    'maya.lin@acmesaas.io',
    '+1-512-555-0194',
    'Acme SaaS Corp',
    0,
    1,
    daysAgoIso(1)
  ).lastInsertRowid;

  db.prepare(`
    INSERT INTO lead_matches (lead_id, consultant_id, match_source, unlocked, fee_paid, created_at)
    VALUES (?, ?, 'get_matched', 1, 0, ?)
  `).run(lead3Id, consultantIds['elena-rostova'], daysAgoIso(1));

  // Initial Bookings for Booking Reports
  const insertBooking = db.prepare(`
    INSERT INTO bookings (
      consultant_id, client_user_id, client_name, client_email, booking_date,
      start_time, end_time, timezone, topic, fee_amount, payment_id, meeting_link, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?)
  `);

  insertBooking.run(
    consultantIds['arjun-mehta'],
    clientUsId,
    'Maya Lin',
    'client.us@acmesaas.io',
    daysFromNowIso(2).slice(0, 10),
    '11:00',
    '11:45',
    'Asia/Kolkata',
    'FastAPI Concurrency & Connection Pool Review',
    85,
    'https://meet.stackbridge.local/room/sb-849201',
    'confirmed',
    daysAgoIso(1)
  );
  insertBooking.run(
    consultantIds['marcus-vance'],
    clientUsId,
    'Maya Lin',
    'client.us@acmesaas.io',
    daysAgoIso(5).slice(0, 10),
    '14:00',
    '14:45',
    'America/New_York',
    'Next.js App Router Migration Assessment',
    75,
    'https://meet.stackbridge.local/room/sb-731904',
    'completed',
    daysAgoIso(7)
  );

  // Initial Direct Messages (Tier 4 consultant <-> Client)
  db.prepare(`
    INSERT INTO messages (thread_id, sender_user_id, recipient_user_id, consultant_id, body, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    `c${consultantIds['arjun-mehta']}_u${clientUsId}`,
    clientUsId,
    consultantUsers['arjun-mehta'].id,
    consultantIds['arjun-mehta'],
    'Hi Arjun, we saw your fintech ledger portfolio. Can we review our FastAPI worker queue during Thursday morning slot?',
    daysAgoIso(1)
  );
  db.prepare(`
    INSERT INTO messages (thread_id, sender_user_id, recipient_user_id, consultant_id, body, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    `c${consultantIds['arjun-mehta']}_u${clientUsId}`,
    consultantUsers['arjun-mehta'].id,
    clientUsId,
    consultantIds['arjun-mehta'],
    'Hello Maya — yes, Thursday is open on my calendar. Please share your current DB engine and peak RPS before our call.',
    daysAgoIso(0.5)
  );

  // 3 Banner Advertisement Spaces
  const insertBanner = db.prepare(`
    INSERT INTO banners (slot_key, title, subtitle, cta_text, cta_url, sponsor_name, badge_label, active, impressions, clicks)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  insertBanner.run(
    'home_mid_banner',
    'Need a Structured Architecture Audit Before Hiring Full-Time?',
    'Use our Get Matched intake to pair your repository with verified Fractional CTOs and receive free consultant matches.',
    'Start Free Matching',
    '/get-matched',
    'StackBridge Advisory',
    'Featured Service',
    1240,
    94
  );
  insertBanner.run(
    'directory_top_banner',
    'Upgrade to Verified or Exclusive Partner for Direct Client Messaging & Lower Lead Fees',
    'Paid tier consultants unlock direct client chat, $5 or $0 lead access, and optional Homepage Showcase placement.',
    'View 4x2 Plans',
    '/plans',
    'StackBridge Membership',
    'Consultant Growth',
    980,
    68
  );
  insertBanner.run(
    'detail_sidebar_banner',
    'Zero-Lock-In Offboarding Documentation Standards',
    'Every Verified & Partner consultant delivers architecture runbooks so internal engineering teams inherit clean systems.',
    'Read Case Studies',
    '/case-studies',
    'BusinessLabs Standards',
    'Engineering Quality',
    645,
    41
  );

  // Case Studies + Open Comments
  const insertCaseStudy = db.prepare(`
    INSERT INTO case_studies (slug, title, category, summary, content, author_name, metrics, published_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const cs1Id = insertCaseStudy.run(
    'stabilizing-ai-generated-fintech-backend',
    'Stabilizing an AI-Generated Fintech Backend for 40,000 Concurrent Users',
    'Python & Cloud Architecture',
    'How a 6-person startup brought in a Fractional CTO for 12 hours/week to resolve race conditions, add documentation, and avoid a $280k agency rewrite.',
    `Many startups now generate 80–90% of initial product code using AI tools. While initial feature velocity is high, hidden concurrency flaws and missing documentation often stall enterprise launches.\n\nIn this engagement, Acme SaaS partnered with Fractional CTO Arjun Mehta through StackBridge Directory. Instead of discarding the existing FastAPI codebase, Arjun conducted a 3-part architecture audit:\n\n1. Database & Idempotency Hardening: Replaced ad-hoc ORM writes with explicit PostgreSQL transactions and Redis idempotency keys.\n2. Unbiased Stack Validation: Kept Python and PostgreSQL rather than introducing an unnecessary microservices rewrite.\n3. Offboarding Playbook: Authored 18 Architecture Decision Records (ADRs) and CI/CD runbooks so two newly hired mid-level engineers onboarded in under 4 days.`,
    'Sarah Jenkins, StackBridge Editorial',
    JSON.stringify(['p99 latency: 1.4s -> 110ms', 'AWS spend reduced by 32%', '4-day engineer onboarding']),
    daysAgoIso(18)
  ).lastInsertRowid;

  const cs2Id = insertCaseStudy.run(
    'woocommerce-flash-sale-concurrency-recovery',
    'Eliminating Checkout Lock Contention on a High-Volume WordPress Store',
    'WordPress & WooCommerce',
    'A retail SMB eliminated 504 timeouts during 2,400 concurrent checkout sessions through targeted MySQL indexing and Redis object caching.',
    `When flash sales triggered 2,400 simultaneous cart updates, standard shared hosting collapsed under wp_options autoload bloat and unindexed postmeta queries.\n\nTechnical Consultant David Okafor profiled slow queries, moved session storage to Redis, and implemented queue-backed webhook processing—preserving the client's existing WordPress editorial workflow while quadrupling peak checkout throughput.`,
    'Sarah Jenkins, StackBridge Editorial',
    JSON.stringify(['2,400 concurrent checkouts', 'Zero 504 gateway timeouts', 'Delivered in 3 weeks']),
    daysAgoIso(9)
  ).lastInsertRowid;

  const insertComment = db.prepare(`
    INSERT INTO case_study_comments (case_study_id, user_id, author_name, author_role, author_tier, body, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertComment.run(cs1Id, clientUsId, 'Maya Lin', 'client', 0, 'The ADR documentation step saved our incoming backend hires weeks of reverse-engineering.', daysAgoIso(12));
  insertComment.run(cs1Id, consultantUsers['arjun-mehta'].id, 'Arjun Mehta', 'consultant', 4, 'Happy to share the ADR template we used—keeping the core stack intact saved over 4 months of rewrite risk.', daysAgoIso(10));
  insertComment.run(cs2Id, consultantUsers['david-okafor'].id, 'David Okafor', 'consultant', 3, 'Autoloaded options over 1MB are the #1 hidden culprit we see on growing WooCommerce stores.', daysAgoIso(5));

  // Initial Branded Email Logs
  logEmail('arjun.mehta@stackbridge.io', 'Arjun Mehta', 'welcome', {
    name: 'Arjun Mehta',
    email: 'arjun.mehta@stackbridge.io',
    role: 'consultant'
  });
  logEmail('client.us@acmesaas.io', 'Maya Lin', 'booking_confirmation', {
    recipientName: 'Maya Lin',
    clientName: 'Maya Lin',
    consultantName: 'Arjun Mehta',
    bookingDate: daysFromNowIso(2).slice(0, 10),
    startTime: '11:00',
    endTime: '11:45',
    timezone: 'Asia/Kolkata',
    topic: 'FastAPI Concurrency & Connection Pool Review',
    feeAmount: 85,
    meetingLink: 'https://meet.stackbridge.local/room/sb-849201'
  });

  ensureClientDashboardSeeds();
  ensureAdminSeeds();
}

function ensureClientDashboardSeeds() {
  const clientRow = db.prepare("SELECT id, name, company FROM users WHERE email = 'client.us@acmesaas.io'").get();
  if (!clientRow) return;

  const existingProposals = db.prepare('SELECT COUNT(*) AS cnt FROM proposals').get();
  const leadRow = db.prepare('SELECT id, title FROM leads WHERE client_user_id = ? ORDER BY id ASC LIMIT 1').get(clientRow.id);
  const arjun = db.prepare("SELECT id FROM consultants WHERE slug = 'arjun-mehta'").get();
  const marcus = db.prepare("SELECT id FROM consultants WHERE slug = 'marcus-vance'").get();

  if (existingProposals.cnt === 0 && leadRow) {
    if (arjun) {
      db.prepare(`
        INSERT OR IGNORE INTO proposals (lead_id, consultant_id, pitch, proposed_budget, estimated_timeline, status, created_at)
        VALUES (?, ?, ?, 135, '3 weeks', 'pending', ?)
      `).run(
        leadRow.id,
        arjun.id,
        'I will audit your FastAPI worker queues, PostgreSQL transactions, and Redis idempotency keys with full ADR handoff docs.',
        daysAgoIso(2)
      );
    }
    if (marcus) {
      db.prepare(`
        INSERT OR IGNORE INTO proposals (lead_id, consultant_id, pitch, proposed_budget, estimated_timeline, status, created_at)
        VALUES (?, ?, ?, 115, '4 weeks', 'shortlisted', ?)
      `).run(
        leadRow.id,
        marcus.id,
        'I can perform a complete TypeScript/React + API load-hardening sprint with automated Playwright & CI checks.',
        daysAgoIso(1)
      );
    }
  }

  const existingEngagements = db.prepare('SELECT COUNT(*) AS cnt FROM engagements').get();
  if (existingEngagements.cnt === 0 && arjun) {
    db.prepare(`
      INSERT INTO engagements (client_user_id, consultant_id, lead_id, project_title, work_status, agreement_details, deliverables_notes, created_at)
      VALUES (?, ?, ?, ?, 'In progress', ?, ?, ?)
    `).run(
      clientRow.id,
      arjun.id,
      leadRow ? leadRow.id : null,
      leadRow ? leadRow.title : 'FastAPI Concurrency & Connection Pool Review',
      'Fractional CTO Advisory · 10 hrs/week at $135/hr · Bi-weekly architecture checkpoints',
      'Delivered ADR-001 (PostgreSQL Pooling) and Redis idempotency specification. Final handoff runbook scheduled next week.',
      daysAgoIso(5)
    );
  }

  const existingNotifs = db.prepare('SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ?').get(clientRow.id);
  if (existingNotifs.cnt === 0) {
    const insertNotif = db.prepare(`
      INSERT INTO notifications (user_id, type, title, body, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertNotif.run(clientRow.id, 'proposal', 'New consultant proposal received', 'Arjun Mehta submitted a proposal for your project.', 0, daysAgoIso(2));
    insertNotif.run(clientRow.id, 'booking', 'Booking confirmed', 'Your consultation with Arjun Mehta is confirmed with meeting link ready.', 0, daysAgoIso(1));
    insertNotif.run(clientRow.id, 'message', 'New message received', 'Arjun Mehta replied to your message thread.', 0, daysAgoIso(0.5));
  }
}

function ensureAdminSeeds() {
  const { CATEGORY_TREE, MEMBERSHIP_PLANS, TIERS } = require('./constants');
  const now = new Date().toISOString();

  const catCount = db.prepare('SELECT COUNT(*) AS cnt FROM platform_categories').get()?.cnt || 0;
  if (catCount === 0) {
    const insertCat = db.prepare(`
      INSERT INTO platform_categories (main_category, sub_category, skills_json, sort_order, active, created_at)
      VALUES (?, ?, ?, ?, 1, ?)
    `);
    const tree = CATEGORY_TREE[0];
    tree.subCategories.forEach((sc, idx) => {
      insertCat.run(tree.main, sc.name, JSON.stringify(sc.subSubCategories || []), idx + 1, now);
    });
  }

  const planCount = db.prepare('SELECT COUNT(*) AS cnt FROM membership_plans_config').get()?.cnt || 0;
  if (planCount === 0) {
    const insertPlan = db.prepare(`
      INSERT INTO membership_plans_config (
        code, tier, variant, name, monthly_price_usd, homepage_featured,
        lead_unlock_fee_usd, direct_chat_enabled, min_completed_projects, active, benefits_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    for (const p of MEMBERSHIP_PLANS) {
      const tMeta = TIERS[p.tier] || TIERS[1];
      insertPlan.run(
        p.code,
        p.tier,
        p.variant,
        p.name,
        p.monthlyPriceUsd,
        p.homepageFeatured ? 1 : 0,
        p.leadUnlockFeeUsd,
        p.directChatEnabled ? 1 : 0,
        p.minCompletedProjects,
        JSON.stringify([
          tMeta.description,
          p.directChatEnabled ? 'Direct Client Messaging Enabled' : 'Direct Messaging Locked',
          `$${p.leadUnlockFeeUsd} Lead Access Fee`,
          p.homepageFeatured ? 'Includes +$50/mo Homepage Showcase' : 'Standard Listing'
        ])
      );
    }
  }

  const upsertSetting = db.prepare(`
    INSERT OR IGNORE INTO platform_settings (setting_key, setting_value_json, updated_by, updated_at)
    VALUES (?, ?, 'system', ?)
  `);

  upsertSetting.run(
    'ai_config',
    JSON.stringify({
      welcomeMessage: 'Hello! Describe your project goals, expected scale, budget, and timeline so I can match you with verified Fractional CTOs.',
      systemInstructions: 'Match exclusively against verified active consultants in the SQLite database. Never fabricate consultant profiles or availability.',
      priorityRule: 'Tier 4 Exclusive > Tier 3 Premium > Tier 2 Verified > Tier 1 Standard + Homepage Featured boost',
      leadCreationRule: 'Respect membership tier lead-unlock fees; AI leads must not bypass Tier 1-3 unlock rules.',
      escalationEmail: 'support@stackbridge.io',
      faqs: [
        { q: 'How do membership tiers work?', a: 'Tier 1 Standard is free ($25/lead); Tier 2/3 paid plans unlock $5/lead & direct chat; Tier 4 Exclusive gets $0 unlimited leads.' },
        { q: 'Which payment gateways are supported?', a: 'Razorpay (INR) for India and Stripe (USD) outside India.' }
      ]
    }),
    now
  );

  upsertSetting.run(
    'seo_settings',
    JSON.stringify({
      siteTitle: 'StackBridge — Technical Consultants & Fractional CTO Directory',
      metaDescription: 'Find verified fractional CTOs, technical consultants, and senior architects by programming stack, schedule availability, budget, and timezone.',
      keywords: 'fractional CTO, technical consultants directory, Python, Java, WordPress, architecture audit',
      ogTitle: 'StackBridge — CXO Marketplace'
    }),
    now
  );

  upsertSetting.run(
    'website_settings',
    JSON.stringify({
      siteName: 'StackBridge',
      homepageShowcaseLimit: 30,
      homepageShowcaseDays: 30,
      featuredAddonPriceUsd: 50,
      maintenanceBanner: '',
      allowPublicRegistration: true
    }),
    now
  );

  upsertSetting.run(
    'general_settings',
    JSON.stringify({
      supportEmail: 'support@stackbridge.io',
      autoDowngradeOnNonPayment: true,
      enforceGatewayVerification: true,
      requireGitHubLinkedInForVerification: true
    }),
    now
  );

  const auditCount = db.prepare('SELECT COUNT(*) AS cnt FROM audit_logs').get()?.cnt || 0;
  if (auditCount === 0) {
    db.prepare(`
      INSERT INTO audit_logs (admin_email, admin_role, action, target_type, target_id, details, created_at)
      VALUES ('admin@stackbridge.io', 'super_admin', 'platform_initialized', 'system', '0', 'Initialized StackBridge RBAC, categories, 4x2 plans, and audit trail.', ?)
    `).run(now);
  }
}

module.exports = {
  seedDatabaseIfEmpty,
  ensureClientDashboardSeeds,
  ensureAdminSeeds
};
