"use server";

import { recordAuditLog, getClaimAuditTrail, AuditAction, AuditLogEntry } from "@/lib/audit/logger";
import { getSession } from "@/lib/auth/session";

export interface AuditTrailActionResult {
  success: boolean;
  logs: AuditLogEntry[];
}

/**
 * Fetches the complete immutable audit trail for a claim.
 */
export async function getClaimAuditTrailAction(
  claimId: string
): Promise<AuditTrailActionResult> {
  const logs = await getClaimAuditTrail(claimId);
  return {
    success: true,
    logs,
  };
}

/**
 * Logs an interactive client-side audit event (e.g. Viewing a medical PDF or slotting a card).
 */
export async function recordClientAuditAction(params: {
  claimId: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  reason?: string;
  before?: Record<string, any>;
  after?: Record<string, any>;
}) {
  const session = await getSession();

  await recordAuditLog({
    actorId: session.userId,
    actorName: session.name,
    actorRole: session.role,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    claimId: params.claimId,
    reason: params.reason,
    before: params.before,
    after: params.after,
  });

  return { success: true };
}
