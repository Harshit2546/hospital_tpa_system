"use server";

import { requireAuth, RbacError } from "@/lib/auth/rbac";
import { INITIAL_CLAIMS } from "@/lib/mock-data";
import { computeChecklistGaps, GapComputationResult } from "@/engine/gaps";
import { validateClaimDispatch, DispatchValidationOutput } from "@/engine/dispatch";
import { ResolvedChecklistRule, ConfirmedDocument } from "@/engine/rules";
import { revalidatePath } from "next/cache";

export interface DispatchActionResult {
  success: boolean;
  statusCode: 200 | 401 | 403 | 409 | 422 | 500;
  message?: string;
  error?: string;
  isOverridden?: boolean;
  newVersion?: number;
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
}): Promise<DispatchActionResult> {
  const { claimId, clientVersion, overrideReason } = params;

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

  // 5. Evaluate deterministic gaps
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

  revalidatePath("/claims");
  revalidatePath(`/claims/${claimId}/docs`);

  return {
    success: true,
    statusCode: 200,
    isOverridden: validation.isOverridden,
    newVersion: claim.version,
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

  return {
    success: true,
    statusCode: 200,
    message: `Gap for '${gapDocTypeId}' overridden by ${session.name} (Desk Head).`,
  };
}
