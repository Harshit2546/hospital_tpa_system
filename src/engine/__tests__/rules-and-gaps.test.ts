import { describe, it, expect } from "vitest";
import {
  resolveChecklistRules,
  ChecklistRuleDefinition,
} from "../rules";
import { computeChecklistGaps } from "../gaps";

describe("Deterministic Rules Engine - Scope Inheritance", () => {
  const sampleRules: ChecklistRuleDefinition[] = [
    // Global defaults (Priority 4)
    {
      id: "r1",
      scopeKey: "G",
      stage: "PRE_AUTH",
      docTypeId: "ID_PROOF",
      requirement: "MANDATORY",
      minCount: 1,
    },
    {
      id: "r2",
      scopeKey: "G",
      stage: "PRE_AUTH",
      docTypeId: "DOCTOR_NOTES",
      requirement: "MANDATORY",
      minCount: 1,
    },
    // Procedure only: Total Knee Replacement needs Implant Sticker (Priority 3)
    {
      id: "r3",
      scopeKey: "P:proc_knee",
      procedureId: "proc_knee",
      stage: "PRE_AUTH",
      docTypeId: "IMPLANT_STICKER",
      requirement: "MANDATORY",
      minCount: 1,
    },
    // Payer only: Company C requires Policy Copy (Priority 2)
    {
      id: "r4",
      scopeKey: "I:payer_c",
      payerId: "payer_c",
      stage: "PRE_AUTH",
      docTypeId: "POLICY_COPY",
      requirement: "MANDATORY",
      minCount: 1,
    },
    // Payer + Procedure: Company B + Gall Bladder requires Ultrasound (Priority 1)
    {
      id: "r5",
      scopeKey: "IP:payer_b:proc_gall",
      payerId: "payer_b",
      procedureId: "proc_gall",
      stage: "PRE_AUTH",
      docTypeId: "ULTRASOUND_REPORT",
      requirement: "MANDATORY",
      minCount: 1,
    },
    // Override: Company B + Gall Bladder overrides Global DOCTOR_NOTES to NOT_REQUIRED
    {
      id: "r6",
      scopeKey: "IP:payer_b:proc_gall",
      payerId: "payer_b",
      procedureId: "proc_gall",
      stage: "PRE_AUTH",
      docTypeId: "DOCTOR_NOTES",
      requirement: "NOT_REQUIRED",
      minCount: 0,
    },
  ];

  it("resolves global rules when no specific rules match", () => {
    const resolved = resolveChecklistRules({
      payerId: "payer_unknown",
      procedureId: "proc_unknown",
      stage: "PRE_AUTH",
      allRules: sampleRules,
    });

    const docTypeIds = resolved.map((r) => r.docTypeId);
    expect(docTypeIds).toContain("ID_PROOF");
    expect(docTypeIds).toContain("DOCTOR_NOTES");
    expect(resolved.length).toBe(2);
  });

  it("applies procedure-only override for knee replacement", () => {
    const resolved = resolveChecklistRules({
      payerId: "payer_generic",
      procedureId: "proc_knee",
      stage: "PRE_AUTH",
      allRules: sampleRules,
    });

    const docTypeIds = resolved.map((r) => r.docTypeId);
    expect(docTypeIds).toContain("IMPLANT_STICKER");
    expect(docTypeIds).toContain("ID_PROOF");
    expect(docTypeIds).toContain("DOCTOR_NOTES");
    expect(resolved.length).toBe(3);
  });

  it("highest priority wins: Payer+Procedure override removes DOCTOR_NOTES via NOT_REQUIRED", () => {
    const resolved = resolveChecklistRules({
      payerId: "payer_b",
      procedureId: "proc_gall",
      stage: "PRE_AUTH",
      allRules: sampleRules,
    });

    const docTypeIds = resolved.map((r) => r.docTypeId);
    expect(docTypeIds).toContain("ULTRASOUND_REPORT");
    expect(docTypeIds).toContain("ID_PROOF");
    // DOCTOR_NOTES was overridden to NOT_REQUIRED, so it must not be in the active checklist
    expect(docTypeIds).not.toContain("DOCTOR_NOTES");
  });
});

describe("Deterministic Gap Engine - Recency, Cardinality & Patient Mismatch", () => {
  const resolvedRules = [
    {
      docTypeId: "PLATELET_REPORT",
      stage: "ENHANCEMENT" as const,
      requirement: "MANDATORY" as const,
      minCount: 1,
      maxAgeHours: 24, // Must be within last 24 hours
      sourceScopeKey: "P:proc_dengue",
      priority: 3,
    },
    {
      docTypeId: "ID_PROOF",
      stage: "ENHANCEMENT" as const,
      requirement: "MANDATORY" as const,
      minCount: 1,
      sourceScopeKey: "G",
      priority: 4,
    },
  ];

  it("flags STALE gap when report is older than maxAgeHours (CLM-3385 Dengue case)", () => {
    const now = new Date("2026-11-06T10:00:00Z");
    const staleDate = new Date("2026-11-04T10:00:00Z"); // 48 hours old (> 24 hours)

    const confirmedDocs = [
      {
        id: "doc-1",
        docTypeId: "PLATELET_REPORT",
        documentDate: staleDate,
      },
      {
        id: "doc-2",
        docTypeId: "ID_PROOF",
        documentDate: now,
      },
    ];

    const result = computeChecklistGaps({
      resolvedRules,
      confirmedDocs,
      referenceDate: now,
    });

    expect(result.isSatisfied).toBe(false);
    expect(result.gaps.length).toBe(1);
    expect(result.gaps[0].docTypeId).toBe("PLATELET_REPORT");
    expect(result.gaps[0].reason).toBe("STALE");
  });

  it("satisfies gap when fresh report within maxAgeHours is provided", () => {
    const now = new Date("2026-11-06T10:00:00Z");
    const freshDate = new Date("2026-11-06T08:00:00Z"); // 2 hours old (< 24 hours)

    const confirmedDocs = [
      {
        id: "doc-1",
        docTypeId: "PLATELET_REPORT",
        documentDate: freshDate,
      },
      {
        id: "doc-2",
        docTypeId: "ID_PROOF",
        documentDate: now,
      },
    ];

    const result = computeChecklistGaps({
      resolvedRules,
      confirmedDocs,
      referenceDate: now,
    });

    expect(result.isSatisfied).toBe(true);
    expect(result.gaps.length).toBe(0);
    expect(result.satisfiedMandatoryRules).toBe(2);
  });

  it("flags PATIENT_MISMATCH and does not count mismatched document toward satisfaction", () => {
    const now = new Date();
    const confirmedDocs = [
      {
        id: "doc-1",
        docTypeId: "ID_PROOF",
        patientMismatch: true, // Mismatched patient name/policy
      },
    ];

    const result = computeChecklistGaps({
      resolvedRules: [
        {
          docTypeId: "ID_PROOF",
          stage: "PRE_AUTH",
          requirement: "MANDATORY",
          minCount: 1,
          sourceScopeKey: "G",
          priority: 4,
        },
      ],
      confirmedDocs,
      referenceDate: now,
    });

    expect(result.isSatisfied).toBe(false);
    expect(result.gaps[0].reason).toBe("PATIENT_MISMATCH");
  });
});
