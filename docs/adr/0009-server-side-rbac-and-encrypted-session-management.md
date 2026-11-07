# 9. Server-Side RBAC & Encrypted Session Management

Date: 2026-11-07
Status: Accepted

## Context
In a fast-paced 180-bed hospital insurance desk (Nashik), 9 team members operate across two distinct tiers of contractual authority:
1. **Insurance Desk Executives** (e.g. Pooja Kulkarni): Responsible for document collection, uploading, slotting, and field verification.
2. **Insurance Desk Head / Authorized Approver** (e.g. Ramesh Iyer): Holds exclusive legal authority to override checklist gaps and sign off on final pre-authorizations dispatched to TPAs and insurers.

Allowing role state to reside purely in client-side React memory (`useState` or localStorage) poses severe clinical and regulatory risks:
- Any user could manipulate local state or send forged requests directly to server actions, triggering unauthorized dispatches to insurers.
- Contractual compliance under IRDAI requires an immutable audit record indicating precisely which authorized human approver signed off on each pre-authorization or gap override.

## Decision
We implemented a **defense-in-depth, server-enforced RBAC architecture**:

1. **Encrypted HTTP-Only Sessions via `iron-session` v8 (`src/lib/auth/session.ts`)**:
   - Session data is sealed and encrypted using **AES-256-GCM** with a minimum 32-character server secret.
   - Cookies carry `httpOnly: true`, `sameSite: "lax"`, and `secure: true` (in production), preventing client-side JavaScript access and XSS theft.
   - An 8-hour TTL (`maxAge: 28800`) enforces shift-based re-authentication.

2. **Server-Side Enforcement on Every Server Action (`src/lib/auth/rbac.ts`)**:
   - A centralized guard `requireAuth({ allowedRoles, requireApprovalCapability })` executes on every mutation.
   - `uploadDocumentAction`: Restricted to authenticated desk staff (`EXECUTIVE` or `DESK_HEAD`).
   - `dispatchClaimAction` & `overrideGapAction`: **Desk Head Exclusive** (`canApprove === true`). Unprivileged callers receive **HTTP 403 Forbidden**.

3. **Multi-User Concurrency Handling**:
   - **Different Claims**: Fully isolated, independent non-blocking server actions and database transactions.
   - **Same Claim**: Guarded by a two-layer defense:
     1. Proactive 15-minute soft lease (`lockedById`, `lockExpiresAt`) warning other users with a read-only lock.
     2. Atomic Version Fencing (`clientVersion !== claim.version` -> **HTTP 409 Conflict**), guaranteeing that concurrent clicks on dispatch never submit duplicate claims to payer portals.

4. **Cryptographic `RuleSnapshot` Freezing**:
   - Valid dispatches freeze the entire checklist state into a SHA-256 digest alongside the authorizer's user ID and timestamp, establishing an unalterable audit trail.

## Consequences

### Positive
- **Tamper-Proof Authorization**: Browser devtools cannot alter session roles or grant approval capabilities.
- **IRDAI Audit Compliance**: Every override and dispatch is cryptographically sealed with the exact authorizer persona.
- **Race Condition Prevention**: Insurers are strictly protected from receiving duplicate claim dispatches.

### Negative / Trade-offs
- Switching roles requires a server action round-trip to re-seal the encrypted cookie, but ensures full cryptographic validity.
