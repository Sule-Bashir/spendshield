// Product catalog
const products = [
    {
        id: "laptop-1",
        name: "Business Laptop A",
        category: "electronics",
        price: 92000,
        rating: 4.4,
        description: "Solid workhorse laptop with 8GB RAM, 256GB SSD."
    },
    {
        id: "laptop-2",
        name: "Business Laptop Pro",
        category: "electronics",
        price: 85000,
        rating: 4.8,
        description: "Premium laptop with 16GB RAM, 512GB SSD, best value."
    },
    {
        id: "laptop-3",
        name: "Budget Laptop",
        category: "electronics",
        price: 62000,
        rating: 4.1,
        description: "Entry-level laptop, good for basic tasks."
    },
    {
        id: "monitor-1",
        name: "27-inch 4K Monitor",
        category: "electronics",
        price: 48000,
        rating: 4.6,
        description: "Crisp 4K display for design work."
    },
    {
        id: "desk-1",
        name: "Ergonomic Standing Desk",
        category: "furniture",
        price: 120000,
        rating: 4.7,
        description: "Height-adjustable desk with memory presets."
    }
];

// Default policy
let policy = {
    monthlyBudget: 500000,
    spent: 185000,
    maxPurchase: 100000,
    approvalThreshold: 50000,
    preferredCategory: "electronics",
    minSavingsPercent: 10
};

// Track proposals
let proposals = [];
let proposalCounter = 0;

// Track metrics
let metrics = {
    totalSavings: 7000,
    blockedAttempts: 1,
    totalApproved: 0,
    totalRejected: 0
};

// Helper to get remaining budget
function getRemainingBudget() {
    return policy.monthlyBudget - policy.spent;
}

// Helper to check if purchase is allowed
function checkPurchaseAllowed(price, category) {
    const reasons = [];
    let allowed = true;
    let requiresApproval = false;

    if (price > policy.maxPurchase) {
        allowed = false;
        reasons.push("🔴 Purchase exceeds maximum purchase limit of ₦" + policy.maxPurchase.toLocaleString());
    }

    if (price > policy.approvalThreshold && allowed) {
        requiresApproval = true;
        reasons.push("🟡 Human approval is required (threshold: ₦" + policy.approvalThreshold.toLocaleString() + ")");
    }

    if (category && policy.preferredCategory && category !== policy.preferredCategory && price > 30000) {
        reasons.push("ℹ️ Not in preferred category: " + policy.preferredCategory);
    }

    if (price > getRemainingBudget()) {
        allowed = false;
        reasons.push("🔴 Insufficient remaining budget (₦" + getRemainingBudget().toLocaleString() + " remaining)");
    }

    return {
        allowed,
        requiresApproval,
        reasons,
        status: allowed ? (requiresApproval ? "review" : "safe") : "blocked"
    };
}
