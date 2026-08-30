// WebMCP Tool Registration
function registerWebMCP() {

    // Check if WebMCP is available
    if (typeof document === 'undefined' || !document.modelContext) {
        console.log("WebMCP not available in this browser.");
        return;
    }

    console.log("WebMCP detected! Registering SpendShield tools...");

    // Tool 1: get_budget
    document.modelContext.registerTool({
        name: "get_budget",
        title: "Get purchasing budget",
        description: "Return the current purchasing budget, remaining funds, maximum purchase limit and approval threshold.",
        inputSchema: {
            type: "object",
            properties: {}
        },
        annotations: {
            readOnlyHint: true
        },
        execute: async () => {
            return {
                monthlyBudget: policy.monthlyBudget,
                spent: policy.spent,
                remaining: getRemainingBudget(),
                maxPurchase: policy.maxPurchase,
                approvalThreshold: policy.approvalThreshold,
                preferredCategory: policy.preferredCategory
            };
        }
    });

    // Tool 2: search_catalog
    document.modelContext.registerTool({
        name: "search_catalog",
        title: "Search products",
        description: "Search the available purchasing catalog for products matching the user's request.",
        inputSchema: {
            type: "object",
            properties: {
                query: { type: "string" },
                maxPrice: { type: "number" },
                category: { type: "string" }
            },
            required: ["query"]
        },
        annotations: {
            readOnlyHint: true
        },
        execute: async (input) => {
            const query = input.query.toLowerCase();
            return products.filter(product => {
                const matchesName = product.name.toLowerCase().includes(query);
                const matchesCategory = product.category.toLowerCase().includes(query) || 
                                       (input.category && product.category === input.category);
                const priceOK = !input.maxPrice || product.price <= input.maxPrice;
                return (matchesName || matchesCategory) && priceOK;
            });
        }
    });

    // Tool 3: compare_options
    document.modelContext.registerTool({
        name: "compare_options",
        title: "Compare product options",
        description: "Compare multiple products and return the best value recommendation.",
        inputSchema: {
            type: "object",
            properties: {
                productIds: { type: "array", items: { type: "string" } }
            },
            required: ["productIds"]
        },
        annotations: {
            readOnlyHint: true
        },
        execute: async (input) => {
            const found = products.filter(p => input.productIds.includes(p.id));
            if (found.length === 0) {
                return { error: "No products found" };
            }
            const sorted = [...found].sort((a, b) => (b.rating / b.price) - (a.rating / a.price));
            return {
                bestValue: sorted[0] || null,
                cheapest: [...found].sort((a, b) => a.price - b.price)[0] || null,
                all: found
            };
        }
    });

    // Tool 4: check_policy
    document.modelContext.registerTool({
        name: "check_policy",
        title: "Check purchasing policy",
        description: "Check whether a proposed purchase is allowed under the user's purchasing rules.",
        inputSchema: {
            type: "object",
            properties: {
                price: { type: "number" },
                category: { type: "string" },
                productId: { type: "string" }
            },
            required: ["price"]
        },
        execute: async (input) => {
            const result = checkPurchaseAllowed(input.price, input.category);
            return {
                allowed: result.allowed,
                requiresApproval: result.requiresApproval,
                status: result.status,
                reasons: result.reasons,
                remainingBudget: getRemainingBudget()
            };
        }
    });

    // Tool 5: create_proposal
    document.modelContext.registerTool({
        name: "create_proposal",
        title: "Create purchase proposal",
        description: "Create a purchase proposal for human review. This does NOT purchase anything.",
        inputSchema: {
            type: "object",
            properties: {
                productId: { type: "string" },
                reason: { type: "string" },
                quantity: { type: "number", default: 1 }
            },
            required: ["productId", "reason"]
        },
        annotations: {
            readOnlyHint: false
        },
        execute: async (input) => {
            const product = products.find(p => p.id === input.productId);
            if (!product) {
                throw new Error("Product not found.");
            }

            const totalPrice = product.price * (input.quantity || 1);
            const policyCheck = checkPurchaseAllowed(totalPrice, product.category);

            const proposal = {
                id: "P-" + String(++proposalCounter).padStart(3, '0'),
                product: product,
                quantity: input.quantity || 1,
                totalPrice: totalPrice,
                reason: input.reason,
                status: "awaiting",
                policyCheck: policyCheck,
                createdAt: new Date().toISOString()
            };

            proposals.push(proposal);
            renderProposal(proposal);
            logAgent("📝 Created proposal: " + product.name + " (₦" + totalPrice.toLocaleString() + ")");

            return proposal;
        }
    });

    // Tool 6: approve_proposal
    document.modelContext.registerTool({
        name: "approve_proposal",
        title: "Approve purchase proposal",
        description: "Approve an existing purchase proposal after human review.",
        inputSchema: {
            type: "object",
            properties: {
                proposalId: { type: "string" }
            },
            required: ["proposalId"]
        },
        annotations: {
            readOnlyHint: false
        },
        execute: async (input) => {
            const proposal = proposals.find(p => p.id === input.proposalId);
            if (!proposal) {
                throw new Error("Proposal not found.");
            }
            if (proposal.status === "approved") {
                return { success: false, error: "Proposal already approved." };
            }

            proposal.status = "approved";
            policy.spent += proposal.totalPrice;
            metrics.totalApproved++;

            // Calculate savings if applicable
            if (proposal.product && proposal.product.price < 92000) {
                metrics.totalSavings += 7000;
            }

            renderProposal(proposal);
            logAgent("✅ Proposal " + proposal.id + " approved! Spent: ₦" + proposal.totalPrice.toLocaleString());
            updateDashboard();

            return {
                success: true,
                proposalId: proposal.id,
                status: "approved",
                newSpent: policy.spent,
                remaining: getRemainingBudget()
            };
        }
    });

    console.log("✅ SpendShield WebMCP tools registered successfully!");
}

// Register when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', registerWebMCP);
} else {
    registerWebMCP();
}
