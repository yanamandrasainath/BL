// Membership tiers, 4x2 plan matrix, and 3-level category taxonomy

const TIERS = {
  1: {
    tier: 1,
    name: 'Standard Member',
    badgeLabel: 'Standard Member',
    badgeTone: 'slate',
    minCompletedProjects: 0,
    monthlyPriceUsd: 0,
    leadUnlockFeeUsd: 25,
    directChatEnabled: false,
    description: 'Entry tier for new consultants (0 completed projects). Profile listing and paid lead access.'
  },
  2: {
    tier: 2,
    name: 'Verified Consultant',
    badgeLabel: 'Verified Consultant',
    badgeTone: 'blue',
    minCompletedProjects: 1,
    monthlyPriceUsd: 49,
    leadUnlockFeeUsd: 5,
    directChatEnabled: true,
    description: 'Unlocked at 1-5 completed projects with GitHub/LinkedIn verification. Direct messaging and $5 leads.'
  },
  3: {
    tier: 3,
    name: 'Premium Consultant',
    badgeLabel: 'Premium Consultant',
    badgeTone: 'teal',
    minCompletedProjects: 5,
    monthlyPriceUsd: 99,
    leadUnlockFeeUsd: 5,
    directChatEnabled: true,
    description: 'Unlocked at 5+ completed projects. Priority directory ranking, direct chat, and $5 leads.'
  },
  4: {
    tier: 4,
    name: 'Exclusive Partner Plan',
    badgeLabel: 'Exclusive Partner',
    badgeTone: 'amber',
    minCompletedProjects: 26,
    monthlyPriceUsd: 199,
    leadUnlockFeeUsd: 0,
    directChatEnabled: true,
    description: 'Unlocked above 25 completed projects. Unlimited free leads, top AI chatbot priority, and partner badge.'
  }
};

const HOMEPAGE_FEATURED_ADDON_USD = 50;

// 4x2 Membership Plan Matrix: 4 Tiers x (Standard vs Homepage Featured +$50/mo)
const MEMBERSHIP_PLANS = [
  {
    code: 'tier1_standard',
    tier: 1,
    variant: 'standard',
    name: 'Standard Member — Base',
    monthlyPriceUsd: 0,
    homepageFeatured: false,
    leadUnlockFeeUsd: 25,
    directChatEnabled: false,
    minCompletedProjects: 0
  },
  {
    code: 'tier1_featured',
    tier: 1,
    variant: 'featured',
    name: 'Standard Member + Homepage Featured',
    monthlyPriceUsd: 50,
    homepageFeatured: true,
    leadUnlockFeeUsd: 25,
    directChatEnabled: false,
    minCompletedProjects: 0
  },
  {
    code: 'tier2_standard',
    tier: 2,
    variant: 'standard',
    name: 'Verified Consultant — Base',
    monthlyPriceUsd: 49,
    homepageFeatured: false,
    leadUnlockFeeUsd: 5,
    directChatEnabled: true,
    minCompletedProjects: 1
  },
  {
    code: 'tier2_featured',
    tier: 2,
    variant: 'featured',
    name: 'Verified Consultant + Homepage Featured',
    monthlyPriceUsd: 99,
    homepageFeatured: true,
    leadUnlockFeeUsd: 5,
    directChatEnabled: true,
    minCompletedProjects: 1
  },
  {
    code: 'tier3_standard',
    tier: 3,
    variant: 'standard',
    name: 'Premium Consultant — Base',
    monthlyPriceUsd: 99,
    homepageFeatured: false,
    leadUnlockFeeUsd: 5,
    directChatEnabled: true,
    minCompletedProjects: 5
  },
  {
    code: 'tier3_featured',
    tier: 3,
    variant: 'featured',
    name: 'Premium Consultant + Homepage Featured',
    monthlyPriceUsd: 149,
    homepageFeatured: true,
    leadUnlockFeeUsd: 5,
    directChatEnabled: true,
    minCompletedProjects: 5
  },
  {
    code: 'tier4_standard',
    tier: 4,
    variant: 'standard',
    name: 'Exclusive Partner Plan — Base',
    monthlyPriceUsd: 199,
    homepageFeatured: false,
    leadUnlockFeeUsd: 0,
    directChatEnabled: true,
    minCompletedProjects: 26
  },
  {
    code: 'tier4_featured',
    tier: 4,
    variant: 'featured',
    name: 'Exclusive Partner + Homepage Featured',
    monthlyPriceUsd: 249,
    homepageFeatured: true,
    leadUnlockFeeUsd: 0,
    directChatEnabled: true,
    minCompletedProjects: 26
  }
];

// 3-level Category Hierarchy: Main Category -> Sub-Category (Skills) -> Sub-Sub-Category
const CATEGORY_TREE = [
  {
    main: 'Consultants',
    roleTypes: [
      'Fractional CTO',
      'Technical Consultant',
      'Senior Developer & Freelancer'
    ],
    subCategories: [
      {
        name: 'Python',
        subSubCategories: ['Django', 'FastAPI', 'Data Pipelines']
      },
      {
        name: 'Java',
        subSubCategories: ['Spring Boot', 'Microservices', 'JVM Performance']
      },
      {
        name: 'WordPress',
        subSubCategories: ['WooCommerce', 'Custom Plugins', 'Headless WordPress']
      },
      {
        name: 'JavaScript & TypeScript',
        subSubCategories: ['React & Next.js', 'Node.js APIs', 'System Migrations']
      },
      {
        name: 'Cloud & DevOps',
        subSubCategories: ['AWS Architecture', 'Kubernetes', 'CI/CD & Observability']
      },
      {
        name: 'AI & Data Engineering',
        subSubCategories: ['LLM Integration', 'RAG & Vector Search', 'MLOps']
      }
    ]
  }
];

const USD_TO_INR_RATE = 84;

function getUnlockedMaxTier(completedProjects) {
  if (completedProjects > 25) return 4;
  if (completedProjects >= 5) return 3;
  if (completedProjects >= 1) return 2;
  return 1;
}

function getPlanByCode(code) {
  return MEMBERSHIP_PLANS.find((p) => p.code === code) || MEMBERSHIP_PLANS[0];
}

module.exports = {
  TIERS,
  MEMBERSHIP_PLANS,
  HOMEPAGE_FEATURED_ADDON_USD,
  CATEGORY_TREE,
  USD_TO_INR_RATE,
  getUnlockedMaxTier,
  getPlanByCode
};
