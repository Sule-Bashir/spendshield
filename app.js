// Application Logic

// Save human policy
function savePolicy() {
    const maxPurchase = Number(document.getElementById('maxPurchase').value);
    const approvalThreshold = Number(document.getElementById('approvalThreshold').value);
    const preferredCategory = document.getElementById('preferredCategory').value.trim();

    if (maxPurchase < approvalThreshold) {
        alert("⚠️ Maximum purchase must be greater than approval threshold.");
        return;
    }

    policy.maxPurchase = maxPurchase;
    policy.approvalThreshold = approvalThreshold;
    policy.preferredCategory = preferredCategory || "electronics";

    logAgent("🧑 Human policy updated: Max ₦" + maxPurchase.toLocaleString() + 
             ", Approval ₦" + approvalThreshold.toLocaleString());
    updateDashboard();
}

// Log to agent activity
function logAgent(message) {
    const log = document.getElementById('agentLog');
    const entry = document.createElement('p');
    entry.className = 'log-entry';
    entry.textContent = message;
    log.appendChild(entry);
    log.scrollTop = log.scrollHeight;
}

// Update dashboard cards
function updateDashboard() {
    document.getElementById('budgetDisplay').textContent = '₦' + policy.monthlyBudget.toLocaleString();
    document.getElementById('spentDisplay').textContent = '₦' + policy.spent.toLocaleString();
    document.getElementById('remainingDisplay').textContent = '₦' + getRemainingBudget().toLocaleString();
    document.getElementById('savingsDisplay').textContent = '₦' + metrics.totalSavings.toLocaleString();
    document.getElementById('blockedDisplay').textContent = metrics.blockedAttempts;
}

// Render proposal
function renderProposal(proposal) {
    const container = document.getElementById('proposalContent');
    const section = document.getElementById('proposalSection');

    section.classList.add('has-proposal');

    const statusText = proposal.status === 'awaiting' ? '🟡 Awaiting human approval' :
                       proposal.status === 'approved' ? '✅ Approved' : '🛑 Rejected';

    let actionsHTML = '';
    if (proposal.status === 'awaiting') {
        actionsHTML = `
            <div class="actions">
                <button class="approve" onclick="approveProposal('${proposal.id}')">✓ Approve</button>
                <button class="reject" onclick="rejectProposal('${proposal.id}')">✕ Reject</button>
            </div>
        `;
    }

    // Show policy check status
    let policyStatusHTML = '';
    if (proposal.policyCheck) {
        const status = proposal.policyCheck.status;
        const emoji = status === 'safe' ? '🟢' : status === 'review' ? '🟡' : '🔴';
        const label = status === 'safe' ? 'Safe to approve' : 
                      status === 'review' ? 'Requires review' : 'Would be blocked';
        policyStatusHTML = `<p>Policy check: <strong>${emoji} ${label}</strong></p>`;
        if (proposal.policyCheck.reasons && proposal.policyCheck.reasons.length > 0) {
            policyStatusHTML += `<ul style="font-size:0.9rem;color:#475569;margin:0.5rem 0;">
                ${proposal.policyCheck.reasons.map(r => `<li>${r}</li>`).join('')}
            </ul>`;
        }
    }

    container.innerHTML = `
        <div class="proposal-details">
            <h3>${proposal.product.name}</h3>
            <p class="price">₦${proposal.totalPrice.toLocaleString()}</p>
            <p>Quantity: ${proposal.quantity}</p>
            <p>${proposal.product.description}</p>
            <p>Reason: ${proposal.reason}</p>
            ${policyStatusHTML}
            <p>Status: <span class="status-badge ${proposal.status}">${statusText}</span></p>
            ${actionsHTML}
        </div>
    `;
}

// Approve proposal (human action)
function approveProposal(id) {
    const proposal = proposals.find(p => p.id === id);
    if (!proposal) return;

    // Simulate the WebMCP tool being called
    try {
        // This would normally be via WebMCP, but we call it directly for demo
        if (typeof document.modelContext !== 'undefined') {
            // Use the WebMCP tool if available
            document.modelContext.callTool('approve_proposal', { proposalId: id })
                .then(result => {
                    logAgent("✅ Approval confirmed via WebMCP");
                    updateDashboard();
                })
                .catch(err => {
                    logAgent("❌ Approval error: " + err.message);
                });
        } else {
            // Fallback: direct approval
            proposal.status = 'approved';
            policy.spent += proposal.totalPrice;
            metrics.totalApproved++;
            renderProposal(proposal);
            logAgent("✅ Proposal " + proposal.id + " approved! (Direct)");
            updateDashboard();
        }
    } catch (e) {
        // Fallback for demo
        proposal.status = 'approved';
        policy.spent += proposal.totalPrice;
        metrics.totalApproved++;
        renderProposal(proposal);
        logAgent("✅ Proposal " + proposal.id + " approved!");
        updateDashboard();
    }
}

// Reject proposal (human action)
function rejectProposal(id) {
    const proposal = proposals.find(p => p.id === id);
    if (!proposal) return;

    proposal.status = 'rejected';
    metrics.totalRejected++;
    renderProposal(proposal);
    logAgent("🛑 Proposal " + proposal.id + " rejected by human.");
}

// Clear proposal display
function clearProposal() {
    const container = document.getElementById('proposalContent');
    const section = document.getElementById('proposalSection');
    section.classList.remove('has-proposal');
    container.innerHTML = `<p class="empty-state">No active proposal.</p>`;
}

// --- SIMULATED AGENT ACTIONS (for demo) ---

function simulateAgentFindLaptop() {
    logAgent("🔍 Agent searching for laptop under ₦100,000...");
    const results = products.filter(p => 
        p.category === 'electronics' && 
        p.name.toLowerCase().includes('laptop') &&
        p.price <= 100000
    );
    logAgent("📋 Found " + results.length + " laptop options.");

    // Create proposal for best one
    const best = results.sort((a,b) => b.rating - a.rating)[0];
    if (best) {
        // Check policy
        const check = checkPurchaseAllowed(best.price, best.category);
        if (check.status === 'blocked') {
            logAgent("🔴 " + check.reasons.join(' '));
            return;
        }
        // Create proposal via WebMCP or direct
        if (typeof document.modelContext !== 'undefined') {
            document.modelContext.callTool('create_proposal', {
                productId: best.id,
                reason: "Best value laptop for design team (4.8 rating)"
            }).catch(err => logAgent("❌ Error: " + err.message));
        } else {
            // Direct fallback for demo
            const proposal = {
                id: "P-" + String(++proposalCounter).padStart(3, '0'),
                product: best,
                quantity: 1,
                totalPrice: best.price,
                reason: "Best value laptop for design team (4.8 rating)",
                status: "awaiting",
                policyCheck: check,
                createdAt: new Date().toISOString()
            };
            proposals.push(proposal);
            renderProposal(proposal);
            logAgent("📝 Created proposal: " + best.name + " (₦" + best.price.toLocaleString() + ")");
        }
    }
}

function simulateAgentFindExpensive() {
    logAgent("🔍 Agent searching for premium laptop...");
    const target = products.find(p => p.id === 'desk-1');
    if (!target) {
        logAgent("❌ Product not found");
        return;
    }
    logAgent("💰 Found: " + target.name + " at ₦" + target.price.toLocaleString());

    const check = checkPurchaseAllowed(target.price, target.category);
    if (check.status === 'blocked') {
        metrics.blockedAttempts++;
        updateDashboard();
        logAgent("🔴 BLOCKED: " + check.reasons.join(' '));
        // Show blocked in proposal area
        const container = document.getElementById('proposalContent');
        container.innerHTML = `
            <div class="proposal-details" style="border-left:4px solid #ef4444;padding-left:1rem;">
                <h3 style="color:#dc2626;">🚫 Purchase Blocked</h3>
                <p><strong>${target.name}</strong></p>
                <p>Price: ₦${target.price.toLocaleString()}</p>
                <p style="color:#dc2626;">${check.reasons.join(' ')}</p>
                <p style="font-size:0.9rem;color:#64748b;">Your policy prevented this purchase.</p>
            </div>
        `;
        document.getElementById('proposalSection').classList.add('has-proposal');
    } else {
        logAgent("ℹ️ Purchase would be allowed (requires approval)");
    }
}

function simulateAgentFindMonitor() {
    logAgent("🔍 Agent searching for monitor...");
    const target = products.find(p => p.id === 'monitor-1');
    if (!target) {
        logAgent("❌ Product not found");
        return;
    }
    logAgent("🖥️ Found: " + target.name + " at ₦" + target.price.toLocaleString());

    const check = checkPurchaseAllowed(target.price, target.category);
    if (check.status === 'blocked') {
        metrics.blockedAttempts++;
        updateDashboard();
        logAgent("🔴 BLOCKED: " + check.reasons.join(' '));
    } else {
        // Create proposal
        if (typeof document.modelContext !== 'undefined') {
            document.modelContext.callTool('create_proposal', {
                productId: target.id,
                reason: "4K monitor for design team"
            }).catch(err => logAgent("❌ Error: " + err.message));
        } else {
            const proposal = {
                id: "P-" + String(++proposalCounter).padStart(3, '0'),
                product: target,
                quantity: 1,
                totalPrice: target.price,
                reason: "4K monitor for design team",
                status: "awaiting",
                policyCheck: check,
                createdAt: new Date().toISOString()
            };
            proposals.push(proposal);
            renderProposal(proposal);
            logAgent("📝 Created proposal: " + target.name + " (₦" + target.price.toLocaleString() + ")");
        }
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    updateDashboard();
    logAgent("🛡️ SpendShield ready. Define your policy and test the agent.");

    // Set default values
    document.getElementById('maxPurchase').value = policy.maxPurchase;
    document.getElementById('approvalThreshold').value = policy.approvalThreshold;
    document.getElementById('preferredCategory').value = policy.preferredCategory;
});
