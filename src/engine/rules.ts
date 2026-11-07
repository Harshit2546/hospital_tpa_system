/**
 * Rules Engine & Gap Engine (Deterministic Core)
 *
 * Implements TDD Section 4:
 * 1. 4-tier scope inheritance:
 *    Priority 1 (highest): Payer + Procedure (scopeKey = IP:<payerId>:<procedureId>)
 *    Priority 2: Payer only (scopeKey = I:<payerId>)
 *    Priority 3: Procedure only (scopeKey = P:<procedureId>)
 *    Priority 4 (lowest): Global default (scopeKey = G)
 *
 * 2. Overrides & removal:
 *    A more specific rule replaces a less specific one for the same docTypeId and stage.
 *    Requirement = NOT_REQUIRED lets an override remove an inherited mandatory document.
 *
 * 3. Cardinality & Recency:
 *    minCount: minimum confirmed documents required.
 *    maxAgeHours: maximum age from documentDate to now.
 */

export type ClaimStage = "PRE_AUTH" | "ENHANCEMENT" | "DISCHARGE";
export type Requirement = "MANDATORY" | "OPTIONAL" | "NOT_REQUIRED";

export interface ChecklistRuleDefinition {
  id: string;
  scopeKey: string;
  payerId?: string | null;
  procedureId?: string | null;
  stage: ClaimStage;
  docTypeId: string;
  requirement: Requirement;
  minCount: number;
  maxAgeHours?: number | null;
}

export interface DocumentTypeDefinition {
  id: string;
  code: string;
  label: string;
  keywords: string[];
}

export interface ConfirmedDocument {
  id: string;
  docTypeId: string;
  documentDate?: Date | string | null;
  patientMismatch?: boolean;
}

export interface ResolvedChecklistRule {
  docTypeId: string;
  stage: ClaimStage;
  requirement: Requirement;
  minCount: number;
  maxAgeHours?: number | null;
  sourceScopeKey: string;
  priority: number; // 1 to 4
}

export interface RuleResolutionParams {
  payerId: string;
  procedureId: string;
  stage: ClaimStage;
  allRules: ChecklistRuleDefinition[];
}

/**
 * Priority scoring:
 * Priority 1: Payer + Procedure
 * Priority 2: Payer only
 * Priority 3: Procedure only
 * Priority 4: Global default
 */
export function getScopePriority(scopeKey: string): number {
  if (scopeKey.startsWith("IP:")) return 1;
  if (scopeKey.startsWith("I:")) return 2;
  if (scopeKey.startsWith("P:")) return 3;
  if (scopeKey === "G") return 4;
  return 99; // unknown scope
}

export function buildScopeKey(payerId?: string | null, procedureId?: string | null): string {
  if (payerId && procedureId) return `IP:${payerId}:${procedureId}`;
  if (payerId) return `I:${payerId}`;
  if (procedureId) return `P:${procedureId}`;
  return "G";
}

/**
 * Resolves the effective checklist rules for a given payer, procedure, and stage.
 * Applies inheritance: the highest-priority rule for each docTypeId wins.
 * If the winning rule is NOT_REQUIRED, the document is excluded from the active checklist.
 */
export function resolveChecklistRules(params: RuleResolutionParams): ResolvedChecklistRule[] {
  const { payerId, procedureId, stage, allRules } = params;

  // 1. Filter rules matching this stage and applicable scopes
  const applicableScopeKeys = new Set([
    `IP:${payerId}:${procedureId}`,
    `I:${payerId}`,
    `P:${procedureId}`,
    "G",
  ]);

  const candidateRules = allRules.filter(
    (rule) => rule.stage === stage && applicableScopeKeys.has(rule.scopeKey)
  );

  // 2. Group by docTypeId and pick the highest priority (lowest number)
  const bestRuleByDocType = new Map<string, ResolvedChecklistRule>();

  for (const rule of candidateRules) {
    const priority = getScopePriority(rule.scopeKey);
    const existing = bestRuleByDocType.get(rule.docTypeId);

    if (!existing || priority < existing.priority) {
      bestRuleByDocType.set(rule.docTypeId, {
        docTypeId: rule.docTypeId,
        stage: rule.stage,
        requirement: rule.requirement,
        minCount: rule.minCount,
        maxAgeHours: rule.maxAgeHours,
        sourceScopeKey: rule.scopeKey,
        priority,
      });
    }
  }

  // 3. Return active rules (excluding NOT_REQUIRED which effectively deletes the item)
  return Array.from(bestRuleByDocType.values()).filter(
    (rule) => rule.requirement !== "NOT_REQUIRED"
  );
}
