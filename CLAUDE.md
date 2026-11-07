# Repository Rules & Engineering Conventions

## Core Working Principle
- **Zero-Code-Without-Explanation**: Never write or edit code in any file without first explaining the exact purpose, line-by-line breakdown, and architectural justification to the user.

## Mandatory Architectural Guardrails
1. **Zero-LLM Gatekeeper**: Completeness = resolved mandatory rules minus confirmed documents. Deterministic TypeScript code decides dispatch readiness (HTTP 422 if gaps exist). AI only suggests; humans confirm; nothing is sent to a TPA automatically.
2. **DPDP Act 2023 Compliance**: Data residency strictly in India (`ap-south-1` Mumbai). No plaintext patient identifiers in public endpoints. Append-only audit logs.
3. **Server-Owned Time**: SLA deadlines are stored in UTC on the server and displayed in IST. The browser only renders `(due - now)`.
4. **Optimistic Concurrency & Leases**: 15-minute lease with 60s heartbeat for UX presence + atomic version increment fencing (`UPDATE ... WHERE id=? AND version=?`) returning HTTP 409 on stale collision.

## Build, Test & Lint Commands
- Run unit tests: `npm test` (Vitest, target: 100% passing)
- Run dev server: `npm run dev` (Port 3000 / 3001)
- Verify production build: `npm run build`
- Generate Prisma client: `npx prisma generate`

## Design & UI Tokens
- Governed by installed skills in `.agent/skills/`: `ui-ux-designer`, `tailwind-design-system`.
- Tabular numerals (`.tabular-nums`) for currency (`₹`), timers, and claim codes.
- High density: 36px–40px table rows. Restrained slate palette, reserving saturated color strictly for SLA urgency (Green >30m, Amber <30m, Red overdue).

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

# Agent Operating Guidelines & Memory Protocol

## 1. Session Initialization (Mandatory First Step)
At the start of every new conversation or after a context clear, you MUST perform these actions before writing or modifying code:
1. Read `CLAUDE.md` (this file) for core boundaries and commands.
2. Read `PROGRESS.md` to pick up active loops, open tasks, and recent failures.
3. Check if `graphify-out/GRAPH_REPORT.md` exists. If it does, read it to understand code architecture and "god nodes" instead of raw-searching files.

## 2. Active Session Rules
- **No Hallucinated Imports/APIs:** Query `graphify-out/graph.json` or inspect local definitions rather than guessing module paths.
- **Micro-Tasks & Subagents:** Break complex refactoring into isolated steps.
- **Session Handshake:** Before ending a conversation, you must explicitly summarize your work and output an updated `PROGRESS.md` patch.
