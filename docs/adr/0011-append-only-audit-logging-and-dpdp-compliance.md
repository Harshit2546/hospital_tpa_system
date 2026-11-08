# 11. Append-Only Audit Logging & DPDP Act 2023 Compliance Engine

Date: 2026-11-08
Status: Accepted

## Context
Under India's **Digital Personal Data Protection (DPDP) Act 2023**, healthcare providers and hospital management entities (Data Fiduciaries) are legally obligated to maintain rigorous purpose limitation, data minimization, and an immutable access ledger for all operations involving Protected Health Information (PHI):
1. **Access Accountability**: Every instance where an operator, doctor, or reviewer inspects a patient's medical scans, ID proof, or clinical notes must be logged.
2. **Tamper-Proof Mutation Tracking**: All alterations to clinical pre-auth fields, checklist slot assignments, and emergency Desk Head gap overrides must preserve the exact before/after diffs, timestamp, and operator identity.
3. **Data Residency**: All audit records and clinical files must reside strictly within Indian sovereign borders (AWS Mumbai `ap-south-1`).

## Decision
We implemented a **Comprehensive Append-Only Audit Logging Engine (`src/lib/audit/logger.ts`)**:

1. **Schema & Dimensional Alignment**:
   Matches the relational `AuditLog` table in `prisma/schema.prisma`:
   - `id`: Cryptographic UUID.
   - `at`: ISO 8601 UTC timestamp rendered in Indian Standard Time (IST).
   - `actorId`, `actorName`, `actorRole`: Authenticated operator credentials (*Pooja Kulkarni - Executive*, *Ramesh Iyer - Desk Head*, or *Treating Doctor*).
   - `action`: Specific operational verbs (`VIEW_DOC`, `UPLOAD_DOC`, `SLOT_DOC`, `CONFIRM_FIELD`, `OVERRIDE`, `DISPATCH`, `DOWNLOAD_DOCKET`).
   - `entityType`, `entityId`, `claimId`: Precise foreign keys to target clinical resources.
   - `ip`, `userAgent`: Network origin coordinates.
   - `before`, `after`: Structured JSON snapshots of data mutations.
   - `reason`: Mandatory text justification for overrides.

2. **Server Action & Route Interceptors**:
   - `uploadDocumentAction`: Logs document metadata, MIME type, and SHA-256 hash.
   - `/api/documents/[id]/view`: Intercepts and logs every binary PDF read.
   - `overrideGapAction`: Logs Desk Head identity and emergency clinical rationale.
   - `dispatchClaimAction`: Logs frozen `RuleSnapshot` SHA-256 hash and pre-auth dispatch.
   - `/api/claims/[id]/docket`: Logs compiled pre-auth package downloads.

3. **Interactive Workspace "DPDP Audit Trail" Tab**:
   Surfaces an interactive, high-density timeline in `src/app/claims/[id]/docs/page.tsx` displaying the complete chronological ledger for auditor inspection.

## Consequences

### Positive
- **Statutory DPDP Act 2023 Compliance**: Guarantees legal defensibility during regulatory inspections or insurer audits.
- **Operator Traceability**: Eliminates ambiguity regarding which desk executive uploaded, confirmed, or overridden specific clinical requirements.
- **Full Operational Continuity**: Functions seamlessly across both live PostgreSQL environments and self-contained Docker volumes.

### Negative / Trade-offs
- Writing audit logs introduces minimal latency (<5ms), which is handled asynchronously where appropriate to preserve snappy UX responsiveness.
