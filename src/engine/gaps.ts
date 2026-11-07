import {
  ResolvedChecklistRule,
  ConfirmedDocument,
  DocumentTypeDefinition,
} from "./rules";

export interface GapItem {
  docTypeId: string;
  docTypeCode?: string;
  docTypeLabel?: string;
  requirement: "MANDATORY" | "OPTIONAL";
  requiredCount: number;
  confirmedCount: number;
  reason: "ABSENT" | "INSUFFICIENT_COUNT" | "STALE" | "PATIENT_MISMATCH";
  details?: string;
}

export interface GapComputationResult {
  isSatisfied: boolean;
  totalMandatoryRules: number;
  satisfiedMandatoryRules: number;
  gaps: GapItem[];
  resolvedChecklist: ResolvedChecklistRule[];
}

export interface ComputeGapsParams {
  resolvedRules: ResolvedChecklistRule[];
  confirmedDocs: ConfirmedDocument[];
  docTypesById?: Map<string, DocumentTypeDefinition>;
  referenceDate?: Date; // Defaults to now (UTC)
}

/**
 * Deterministic Gap Computation
 *
 * Evaluation rules:
 * - Documents must match docTypeId.
 * - If maxAgeHours is specified on the rule, documents whose age exceeds maxAgeHours are deemed STALE.
 * - Documents flagged with patientMismatch are rejected from satisfying the rule.
 * - Rule is satisfied if valid confirmed docs >= minCount.
 * - A gap exists for any MANDATORY rule that is not fully satisfied.
 */
export function computeChecklistGaps(params: ComputeGapsParams): GapComputationResult {
  const { resolvedRules, confirmedDocs, docTypesById, referenceDate = new Date() } = params;

  const gaps: GapItem[] = [];
  let satisfiedMandatoryRules = 0;
  const mandatoryRules = resolvedRules.filter((r) => r.requirement === "MANDATORY");

  for (const rule of resolvedRules) {
    const isMandatory = rule.requirement === "MANDATORY";
    const docType = docTypesById?.get(rule.docTypeId);

    // Filter confirmed documents of this type
    const matchingDocs = confirmedDocs.filter((d) => d.docTypeId === rule.docTypeId);

    // Check patient mismatch
    const hasMismatch = matchingDocs.some((d) => d.patientMismatch === true);

    // Check validity against maxAgeHours
    let validDocsCount = 0;
    let staleDocsCount = 0;

    for (const doc of matchingDocs) {
      if (doc.patientMismatch) continue;

      if (rule.maxAgeHours && doc.documentDate) {
        const docDate = new Date(doc.documentDate);
        const diffHours = (referenceDate.getTime() - docDate.getTime()) / (1000 * 60 * 60);

        if (diffHours > rule.maxAgeHours) {
          staleDocsCount++;
          continue;
        }
      }

      validDocsCount++;
    }

    const isRuleSatisfied = validDocsCount >= rule.minCount;

    if (isRuleSatisfied) {
      if (isMandatory) satisfiedMandatoryRules++;
    } else {
      // Determine primary reason for gap
      let reason: GapItem["reason"] = "ABSENT";
      let details: string | undefined;

      if (matchingDocs.length === 0) {
        reason = "ABSENT";
        details = `Missing required document (${rule.minCount} required)`;
      } else if (hasMismatch) {
        reason = "PATIENT_MISMATCH";
        details = `Uploaded document patient details do not match claim`;
      } else if (staleDocsCount > 0 && validDocsCount < rule.minCount) {
        reason = "STALE";
        details = `Document is older than allowed limit of ${rule.maxAgeHours} hours`;
      } else {
        reason = "INSUFFICIENT_COUNT";
        details = `Requires ${rule.minCount} document(s), found ${validDocsCount}`;
      }

      gaps.push({
        docTypeId: rule.docTypeId,
        docTypeCode: docType?.code,
        docTypeLabel: docType?.label,
        requirement: rule.requirement as "MANDATORY" | "OPTIONAL",
        requiredCount: rule.minCount,
        confirmedCount: validDocsCount,
        reason,
        details,
      });
    }
  }

  // The checklist is strictly satisfied if there are ZERO mandatory gaps
  const mandatoryGaps = gaps.filter((g) => g.requirement === "MANDATORY");
  const isSatisfied = mandatoryGaps.length === 0;

  return {
    isSatisfied,
    totalMandatoryRules: mandatoryRules.length,
    satisfiedMandatoryRules,
    gaps,
    resolvedChecklist: resolvedRules,
  };
}
