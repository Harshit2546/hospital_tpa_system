import { describe, it, expect } from "vitest";
import { validateClaimDispatch } from "../dispatch";
import { GapComputationResult } from "../gaps";

describe("Claim Dispatch Validation & Enforcement (TDD Section 4.2 & 10)", () => {
  const satisfiedGaps: GapComputationResult = {
    isSatisfied: true,
    totalMandatoryRules: 2,
    satisfiedMandatoryRules: 2,
    gaps: [],
    resolvedChecklist: [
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
    ],
  };

  const unsatisfiedGaps: GapComputationResult = {
    isSatisfied: false,
    totalMandatoryRules: 2,
    satisfiedMandatoryRules: 1,
    gaps: [
      {
        docTypeId: "ULTRASOUND_REPORT",
        docTypeCode: "ULTRASOUND_REPORT",
        docTypeLabel: "Ultrasound Report",
        requirement: "MANDATORY",
        requiredCount: 1,
        confirmedCount: 0,
        reason: "ABSENT",
        details: "Missing required document (1 required)",
      },
    ],
    resolvedChecklist: satisfiedGaps.resolvedChecklist,
  };

  it("rejects dispatch with HTTP 403 when user does not have canApprove permissions", () => {
    const result = validateClaimDispatch({
      userRole: "EXECUTIVE",
      canApprove: false,
      gapResult: satisfiedGaps,
    });

    expect(result.allowed).toBe(false);
    expect(result.statusCode).toBe(403);
    expect(result.error).toContain("Desk Head or an authorized delegate");
  });

  it("rejects dispatch with HTTP 422 when mandatory gaps exist without an override reason", () => {
    const result = validateClaimDispatch({
      userRole: "DESK_HEAD",
      canApprove: true,
      gapResult: unsatisfiedGaps,
    });

    expect(result.allowed).toBe(false);
    expect(result.statusCode).toBe(422);
    expect(result.error).toContain("unresolved mandatory gap(s)");
  });

  it("rejects dispatch with HTTP 422 if the override reason is insufficient", () => {
    const result = validateClaimDispatch({
      userRole: "DESK_HEAD",
      canApprove: true,
      gapResult: unsatisfiedGaps,
      overrideReason: "ok",
    });

    expect(result.allowed).toBe(false);
    expect(result.statusCode).toBe(422);
  });

  it("allows dispatch with isOverridden = true when Desk Head provides a valid override reason", () => {
    const result = validateClaimDispatch({
      userRole: "DESK_HEAD",
      canApprove: true,
      gapResult: unsatisfiedGaps,
      overrideReason: "Patient is in emergency OT; TPA verbal pre-auth confirmation received via call.",
    });

    expect(result.allowed).toBe(true);
    expect(result.statusCode).toBe(200);
    expect(result.isOverridden).toBe(true);
    expect(result.ruleSnapshot).toBeDefined();
    expect(result.ruleSnapshot?.rulesHash).toHaveLength(64);
  });

  it("allows dispatch and generates frozen rule snapshot with SHA-256 hash when zero gaps exist", () => {
    const result = validateClaimDispatch({
      userRole: "DESK_HEAD",
      canApprove: true,
      gapResult: satisfiedGaps,
    });

    expect(result.allowed).toBe(true);
    expect(result.statusCode).toBe(200);
    expect(result.isOverridden).toBe(false);
    expect(result.ruleSnapshot?.rulesHash).toHaveLength(64);
    expect(JSON.parse(result.ruleSnapshot!.resolvedJson)).toHaveLength(2);
    expect(JSON.parse(result.ruleSnapshot!.gapsJson)).toHaveLength(0);
  });
});
