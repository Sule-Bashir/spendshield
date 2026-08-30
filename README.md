# 🛡️ SpendShield

### Let your AI agent act. Keep control.

SpendShield is a WebMCP-powered procurement guardrail that lets AI agents search, compare, and propose purchases while humans define financial boundaries and approve consequential actions.

## The Problem

AI agents can perform tasks on websites, but giving them unrestricted authority over business purchases creates financial and governance risks. Without guardrails, an agent could accidentally or intentionally make unauthorized purchases.

## The Solution

SpendShield exposes structured purchasing tools through WebMCP. Agents can:

- `get_budget` - Inspect current budget and limits
- `search_catalog` - Find products matching criteria
- `compare_options` - Compare products and find the best value
- `check_policy` - Verify if a purchase is allowed
- `create_proposal` - Create a human-readable purchase proposal
- `approve_proposal` - Human approval for consequential actions

## Three-Tier Guardrail System

| Level | Condition | Action |
|-------|-----------|--------|
| 🟢 SAFE | ≤ ₦50,000 | Agent can act automatically |
| 🟡 REVIEW | ₦50,001 - ₦100,000 | Agent proposes, human approves |
| 🔴 BLOCKED | > ₦100,000 | Agent cannot proceed |

## WebMCP Implementation

SpendShield uses the WebMCP imperative API:

```javascript
document.modelContext.registerTool({
    name: "search_catalog",
    description: "Search the product catalog",
    inputSchema: { /* ... */ },
    execute: async (input) => { /* ... */ }
});
