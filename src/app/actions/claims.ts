"use server";

import { requireAuth, RbacError } from "@/lib/auth/rbac";
import { INITIAL_CLAIMS } from "@/lib/mock-data";
import { computeChecklistGaps, GapComputationResult } from "@/engine/gaps";
import { validateClaimDispatch, DispatchValidationOutput } from "@/engine/dispatch";
import { ResolvedChecklistRule, ConfirmedDocument } from "@/engine/rules";
import { stitchPreAuthDocket } from "@/engine/stitching/docket-stitcher";
import { recordAuditLog } from "@/lib/audit/logger";
import { revalidatePath } from "next/cache";

export interface DispatchActionResult {
  success: boolean;
  statusCode: 200 | 401 | 403 | 409 | 422 | 500;
  message?: string;
  error?: string;
  isOverridden?: boolean;
  newVersion?: number;
  docketUrl?: string;
  docketPageCount?: number;
  ruleSnapshot?: {
    rulesHash: string;
    resolvedJson: string;
    gapsJson: string;
  };
}

export interface OverrideActionResult {
  success: boolean;
  statusCode: 200 | 401 | 403 | 422 | 500;
  message?: string;
  error?: string;
}

/**
 * Derives checklist rules for a claim based on procedure and payer.
 */
function deriveRulesForClaim(procedureName: string): ResolvedChecklistRule[] {
  const rules: ResolvedChecklistRule[] = [
    {
      docTypeId: "ID_PROOF",
      stage: "PRE_AUTH",
      requirement: "MANDATORY",
      minCount: 1,
      sourceScopeKey: "G",
      priority: 4,
    },
    {
      docTypeId: "DOCTOR_NOTES",
      stage: "PRE_AUTH",
      requirement: "MANDATORY",
      minCount: 1,
      sourceScopeKey: "G",
      priority: 4,
    },
  ];

  if (procedureName.includes("Gall bladder") || procedureName.includes("Cholecystectomy")) {
    rules.push({
      docTypeId: "ULTRASOUND_REPORT",
      stage: "PRE_AUTH",
      requirement: "MANDATORY",
      minCount: 1,
      sourceScopeKey: "P",
      priority: 3,
    });
  }

  if (procedureName.toLowerCase().includes("knee")) {
    rules.push(
      {
        docTypeId: "IMPLANT_STICKER",
        stage: "PRE_AUTH",
        requirement: "MANDATORY",
        minCount: 1,
        sourceScopeKey: "P",
        priority: 3,
      },
      {
        docTypeId: "POLICY_COPY",
        stage: "PRE_AUTH",
        requirement: "MANDATORY",
        minCount: 1,
        sourceScopeKey: "G",
        priority: 4,
      }
    );
  }

  if (procedureName.toLowerCase().includes("dengue")) {
    rules.push({
      docTypeId: "PLATELET_REPORT",
      stage: "PRE_AUTH",
      requirement: "MANDATORY",
      minCount: 1,
      maxAgeHours: 24, // 24-hour recency cutoff
      sourceScopeKey: "P",
      priority: 3,
    });
  }

  return rules;
}

/**
 * Desk Head Exclusive: Authorizes pre-auth dispatch to insurer/TPA.
 * Enforces server-side RBAC, optimistic version concurrency, gap satisfaction, and RuleSnapshot freezing.
 */
export async function dispatchClaimAction(params: {
  claimId: string;
  clientVersion?: number;
  overrideReason?: string | null;
  clientDocuments?: Array<{ id: string; docTypeId: string | null; slotState: string }>;
}): Promise<DispatchActionResult> {
  const { claimId, clientVersion, overrideReason, clientDocuments } = params;

  // 1. RBAC Check: Only Desk Head can authorize dispatch
  let session;
  try {
    session = await requireAuth({ requireApprovalCapability: true });
  } catch (err) {
    if (err instanceof RbacError) {
      return { success: false, statusCode: err.statusCode as 401 | 403, error: err.message };
    }
    return { success: false, statusCode: 403, error: "Unauthorized operation." };
  }

  // 2. Locate claim
  const claim = INITIAL_CLAIMS.find((c) => c.id === claimId);
  if (!claim) {
    return { success: false, statusCode: 422, error: `Claim '${claimId}' not found.` };
  }

  // 3. Optimistic Version Fencing: Detect concurrent modifications
  if (clientVersion !== undefined && claim.version !== clientVersion) {
    return {
      success: false,
      statusCode: 409,
      error: `Concurrency Conflict: Claim version mismatch (Client: ${clientVersion}, Server: ${claim.version}). Another user modified or dispatched this claim.`,
    };
  }

  // 4. Duplicate Dispatch Guard
  if (claim.status === "PRE_AUTH_SENT") {
    return {
      success: false,
      statusCode: 409,
      error: "Claim has already been dispatched to the insurer. Dual submission blocked.",
    };
  }

  // 5. Synchronize any client-supplied document slot state
  if (clientDocuments && clientDocuments.length > 0) {
    for (const cDoc of clientDocuments) {
      const match = claim.documents.find((d) => d.id === cDoc.id);
      if (match) {
        match.docTypeId = cDoc.docTypeId;
        match.slotState = cDoc.slotState as any;
      }
    }
  }

  // 6. Evaluate deterministic gaps
  const resolvedRules = deriveRulesForClaim(claim.procedureName);
  const confirmedDocs: ConfirmedDocument[] = claim.documents
    .filter((d) => d.slotState === "CONFIRMED" && d.docTypeId)
    .map((d) => ({
      id: d.id,
      docTypeId: d.docTypeId!,
      confirmedAt: new Date(d.documentDate),
      patientMismatch: d.patientMismatch,
    }));

  const gapResult: GapComputationResult = computeChecklistGaps({
    resolvedRules,
    confirmedDocs,
  });

  // 6. Execute Zero-LLM Dispatch Validation
  const validation: DispatchValidationOutput = validateClaimDispatch({
    userRole: session.role,
    canApprove: session.canApprove,
    gapResult,
    overrideReason,
  });

  if (!validation.allowed) {
    return {
      success: false,
      statusCode: validation.statusCode,
      error: validation.error || "Claim failed dispatch gatekeeper validation.",
    };
  }

  // 7. Atomic State Update & Version Increment
  claim.version += 1;
  claim.status = "PRE_AUTH_SENT";
  claim.reviewState = "APPROVED_TO_SEND";

  // 8. Compile consolidated multi-page Pre-Auth PDF Docket
  const docketDocs = claim.documents
    .filter((d) => d.slotState === "CONFIRMED" || d.docTypeId !== null)
    .map((d) => ({
      id: d.id,
      docTypeId: d.docTypeId || "GENERAL",
      docTypeLabel: d.docTypeId?.replace(/_/g, " ") || "Supporting Document",
      fileName: d.fileName,
      documentDate: d.documentDate,
    }));

  let docketPageCount = 1;
  const docketUrl = `/api/claims/${claimId}/docket`;

  try {
    const docketResult = await stitchPreAuthDocket({
      claimId: claim.id,
      claimNumber: claim.claimNumber,
      patientName: claim.patientName,
      patientAge: claim.patientAge,
      patientGender: claim.patientGender,
      policyNumber: claim.policyNumber,
      memberId: claim.memberId,
      payerName: claim.payerName,
      procedureName: claim.procedureName,
      benchmarkCost: claim.benchmarkCost,
      authorizerName: session.name,
      authorizerRole: "Insurance Desk Head",
      ruleSnapshotHash:
        validation.ruleSnapshot?.rulesHash ||
        "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      documents: docketDocs,
      extractedFields: claim.preAuthFields.map((f) => ({
        label: f.label,
        value: f.value,
      })),
    });
    docketPageCount = docketResult.pageCount;
  } catch {
    // Graceful fallback: docket will be generated dynamically on route demand
  }

  // Record DPDP Act Dispatch Audit Entry
  await recordAuditLog({
    actorId: session.userId,
    actorName: session.name,
    actorRole: session.role,
    action: "DISPATCH",
    entityType: "Claim",
    entityId: claimId,
    claimId,
    after: {
      status: "PRE_AUTH_SENT",
      version: claim.version,
      rulesHash: validation.ruleSnapshot?.rulesHash,
      isOverridden: validation.isOverridden,
    },
    reason:
      overrideReason ||
      "Pre-authorization approved and dispatched under standard checklist compliance.",
  });

  revalidatePath("/claims");
  revalidatePath(`/claims/${claimId}/docs`);

  return {
    success: true,
    statusCode: 200,
    isOverridden: validation.isOverridden,
    newVersion: claim.version,
    docketUrl,
    docketPageCount,
    ruleSnapshot: validation.ruleSnapshot,
    message: validation.isOverridden
      ? `Pre-authorization approved with Desk Head override by ${session.name}. RuleSnapshot frozen.`
      : `Pre-authorization approved and dispatched by ${session.name}. RuleSnapshot frozen.`,
  };
}

/**
 * Desk Head Exclusive: Overrides a specific checklist gap with clinical justification.
 */
export async function overrideGapAction(params: {
  claimId: string;
  gapDocTypeId: string;
  overrideReason: string;
}): Promise<OverrideActionResult> {
  const { gapDocTypeId, overrideReason } = params;

  // 1. RBAC Check
  let session;
  try {
    session = await requireAuth({ requireApprovalCapability: true });
  } catch (err) {
    if (err instanceof RbacError) {
      return { success: false, statusCode: err.statusCode as 401 | 403, error: err.message };
    }
    return { success: false, statusCode: 403, error: "Unauthorized operation." };
  }

  // 2. Minimum clinical rationale length check
  const trimmed = overrideReason.trim();
  if (!trimmed || trimmed.length < 10) {
    return {
      success: false,
      statusCode: 422,
      error: "A valid clinical override rationale must be at least 10 characters long.",
    };
  }

  // Record DPDP Act Override Audit Entry
  await recordAuditLog({
    actorId: session.userId,
    actorName: session.name,
    actorRole: session.role,
    action: "OVERRIDE",
    entityType: "GapItem",
    entityId: gapDocTypeId,
    claimId: params.claimId,
    reason: overrideReason,
  });

  return {
    success: true,
    statusCode: 200,
    message: `Gap for '${gapDocTypeId}' overridden by ${session.name} (Desk Head).`,
  };
}
