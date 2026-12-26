const PLANS = {
  free: {
    id: "free",
    name: "Free",
    priceMonthlyUsd: 0,
    priceMonthlyInr: 0,
    description: "For testing AI support and embedding on a personal site.",
    limits: {
      maxDocuments: 3,
      maxMonthlyMessages: 250,
      maxMonthlyTokens: 100000,
      maxSeats: 1,
      customBranding: false,
    },
  },
  starter: {
    id: "starter",
    name: "Starter",
    priceMonthlyUsd: 19,
    priceMonthlyInr: 1499,
    description: "For growing teams needing custom branding and higher limits.",
    limits: {
      maxDocuments: 25,
      maxMonthlyMessages: 2500,
      maxMonthlyTokens: 1000000,
      maxSeats: 3,
      customBranding: true,
    },
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceMonthlyUsd: 49,
    priceMonthlyInr: 3999,
    description: "For scaling SaaS businesses with high-volume AI & team seats.",
    limits: {
      maxDocuments: 150,
      maxMonthlyMessages: 15000,
      maxMonthlyTokens: 5000000,
      maxSeats: 15,
      customBranding: true,
    },
  },
};

function getPlanConfig(planId) {
  return PLANS[planId] || PLANS.free;
}

function listPlanConfigs() {
  return [PLANS.free, PLANS.starter, PLANS.pro];
}

module.exports = {
  PLANS,
  getPlanConfig,
  listPlanConfigs,
};
