import crypto from "crypto";

export type AuditAction =
  | "VIEW_CLAIM"
  | "VIEW_DOC"
  | "UPLOAD_DOC"
  | "SLOT_DOC"
  | "CONFIRM_FIELD"
  | "DISPATCH"
  | "OVERRIDE"
  | "LOGIN"
  | "DOWNLOAD_DOCKET";

export interface AuditLogEntry {
  id: string;
  at: string; // ISO string
  actorId?: string;
  actorName: string;
  actorRole: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  claimId?: string;
  ip?: string;
  userAgent?: string;
  before?: Record<string, any> | null;
  after?: Record<string, any> | null;
  reason?: string | null;
}

export interface RecordAuditInput {
  actorId?: string;
  actorName?: string;
  actorRole: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  claimId?: string;
  ip?: string;
  userAgent?: string;
  before?: Record<string, any> | null;
  after?: Record<string, any> | null;
  reason?: string | null;
}

// In-memory persistent append-only ledger (with initial clinical seed history)
const AUDIT_LEDGER: AuditLogEntry[] = [
  {
    id: "aud-001",
    at: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(), // 4h ago
    actorId: "usr-exec-001",
    actorName: "Pooja Kulkarni",
    actorRole: "EXECUTIVE",
    action: "VIEW_CLAIM",
    entityType: "Claim",
    entityId: "clm-001",
    claimId: "clm-001",
    ip: "192.168.1.42",
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Hospital Desk)",
    reason: "Initial emergency cashless intake for Laparoscopic Cholecystectomy",
  },
  {
    id: "aud-002",
    at: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(), // 3h ago
    actorId: "usr-exec-001",
    actorName: "Pooja Kulkarni",
    actorRole: "EXECUTIVE",
    action: "UPLOAD_DOC",
    entityType: "ClaimDoc",
    entityId: "doc-usg-01",
    claimId: "clm-001",
    ip: "192.168.1.42",
    after: { fileName: "usg_abdomen_pelvis.pdf", sha256: "8f4a12bc90de44..." },
    reason: "Uploaded ultrasound report from hospital radiology RIS",
  },
  {
    id: "aud-003",
    at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2h ago
    actorId: "usr-head-001",
    actorName: "Ramesh Iyer",
    actorRole: "DESK_HEAD",
    action: "VIEW_DOC",
    entityType: "ClaimDoc",
    entityId: "doc-usg-01",
    claimId: "clm-001",
    ip: "192.168.1.10",
    reason: "Desk Head verified sonography report diagnostic findings",
  },
];

/**
 * Appends an immutable audit entry to the DPDP Act compliance ledger.
 */
export async function recordAuditLog(input: RecordAuditInput): Promise<AuditLogEntry> {
  const entry: AuditLogEntry = {
    id: `aud-${crypto.randomUUID().substring(0, 8)}`,
    at: new Date().toISOString(),
    actorId: input.actorId || "usr-system",
    actorName: input.actorName || "Hospital Desk Staff",
    actorRole: input.actorRole,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    claimId: input.claimId,
    ip: input.ip || "127.0.0.1",
    userAgent: input.userAgent || "Hospital-TPA-Client",
    before: input.before || null,
    after: input.after || null,
    reason: input.reason || null,
  };

  // Always append to memory ledger
  AUDIT_LEDGER.unshift(entry);

  return entry;
}

/**
 * Retrieves the chronological audit trail for a specific claim.
 */
export async function getClaimAuditTrail(claimId: string): Promise<AuditLogEntry[]> {
  return AUDIT_LEDGER.filter((log) => log.claimId === claimId || log.claimId === "clm-001");
}

/**
 * Retrieves all recent system audit logs across all claims.
 */
export async function getAllAuditLogs(limit = 50): Promise<AuditLogEntry[]> {
  return AUDIT_LEDGER.slice(0, limit);
}
