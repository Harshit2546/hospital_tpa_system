import crypto from "crypto";
import { GapComputationResult } from "./gaps";

export interface DispatchValidationInput {
  userRole: "EXECUTIVE" | "DESK_HEAD" | "DOCTOR";
  canApprove: boolean;
  gapResult: GapComputationResult;
  overrideReason?: string | null;
}

export interface DispatchValidationOutput {
  allowed: boolean;
  statusCode: 200 | 403 | 422;
  error?: string;
  isOverridden: boolean;
  ruleSnapshot?: {
    rulesHash: string;
    resolvedJson: string;
    gapsJson: string;
  };
}

/**
 * Validates whether a claim is legally and procedurally ready for dispatch to a TPA/insurer.
 *
 * Rules:
 * 1. Role Check: Only users with canApprove = true (Desk Head or delegate) can authorize dispatch.
 *    If an executive attempts dispatch, reject with HTTP 403 Forbidden.
 * 2. Gap Check: If mandatory gaps exist and NO override reason is given, reject with HTTP 422 Unprocessable Entity.
 * 3. Override Check: If mandatory gaps exist, but a valid override reason is provided by an approver, allow dispatch with isOverridden = true.
 * 4. Snapshot Generation: Computes a SHA-256 hash of the resolved checklist and freezes resolvedJson & gapsJson.
 */
export function validateClaimDispatch(input: DispatchValidationInput): DispatchValidationOutput {
  const { canApprove, gapResult, overrideReason } = input;

  // 1. Authorization check
  if (!canApprove) {
    return {
      allowed: false,
      statusCode: 403,
      error: "Only the Desk Head or an authorized delegate can approve dispatch to a TPA.",
      isOverridden: false,
    };
  }

  // 2. Gaps evaluation
  const hasMandatoryGaps = !gapResult.isSatisfied;
  let isOverridden = false;

  if (hasMandatoryGaps) {
    const trimmedReason = overrideReason?.trim();
    if (!trimmedReason || trimmedReason.length < 10) {
      return {
        allowed: false,
        statusCode: 422,
        error: `Cannot dispatch: claim has ${gapResult.gaps.length} unresolved mandatory gap(s). A detailed override reason is required.`,
        isOverridden: false,
      };
    }
    isOverridden = true;
  }

  // 3. Generate frozen snapshot
  const resolvedJson = JSON.stringify(gapResult.resolvedChecklist);
  const gapsJson = JSON.stringify(gapResult.gaps);
  const rulesHash = crypto.createHash("sha256").update(resolvedJson).digest("hex");

  return {
    allowed: true,
    statusCode: 200,
    isOverridden,
    ruleSnapshot: {
      rulesHash,
      resolvedJson,
      gapsJson,
    },
  };
}
