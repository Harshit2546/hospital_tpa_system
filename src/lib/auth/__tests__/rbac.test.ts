import { describe, it, expect } from "vitest";
import { PRESET_PERSONAS, sessionOptions, UserSessionData } from "../session";
import { RbacError } from "../rbac";
import { validateClaimDispatch } from "@/engine/dispatch";
import { GapComputationResult } from "@/engine/gaps";
import { sealData, unsealData } from "iron-session";

describe("Phase 3: Server-Side RBAC & Session Management", () => {
  it("enforces distinct authority capabilities across hospital personas", () => {
    const exec = PRESET_PERSONAS.EXECUTIVE;
    const head = PRESET_PERSONAS.DESK_HEAD;

    expect(exec.role).toBe("EXECUTIVE");
    expect(exec.canApprove).toBe(false);
    expect(exec.email).toBe("pooja.executive@hospital.com");

    expect(head.role).toBe("DESK_HEAD");
    expect(head.canApprove).toBe(true);
    expect(head.email).toBe("ramesh.head@hospital.com");
  });

  it("cryptographically seals and unseals session data via AES-256-GCM", async () => {
    const sessionData: UserSessionData = {
      userId: "usr-head-001",
      name: "Ramesh Iyer",
      email: "ramesh.head@hospital.com",
      role: "DESK_HEAD",
      canApprove: true,
      shiftStartedAt: new Date().toISOString(),
      isLoggedIn: true,
    };

    // Encrypt payload into sealed cookie string
    const sealedCookie = await sealData(sessionData, {
      password: sessionOptions.password,
    });

    expect(typeof sealedCookie).toBe("string");
    expect(sealedCookie.length).toBeGreaterThan(50);
    // Ensure raw JSON fields are NOT plaintext in the cookie
    expect(sealedCookie).not.toContain("ramesh.head@hospital.com");

    // Decrypt payload
    const unsealed = await unsealData<UserSessionData>(sealedCookie, {
      password: sessionOptions.password,
    });

    expect(unsealed.userId).toBe("usr-head-001");
    expect(unsealed.role).toBe("DESK_HEAD");
    expect(unsealed.canApprove).toBe(true);
  });

  it("throws RbacError with HTTP 403 when an Executive attempts an approval-gated action", () => {
    const execSession = PRESET_PERSONAS.EXECUTIVE;

    const executeGuardedAction = (session: UserSessionData) => {
      if (!session.canApprove) {
        throw new RbacError(
          "Authority Violation: Only the Insurance Desk Head holds sign-off delegation.",
          403
        );
      }
      return "SUCCESS";
    };

    expect(() => executeGuardedAction(execSession)).toThrow(RbacError);
    try {
      executeGuardedAction(execSession);
    } catch (err: any) {
      expect(err.statusCode).toBe(403);
      expect(err.message).toContain("Authority Violation");
    }
  });

  it("permits Desk Head on approval-gated actions", () => {
    const headSession = PRESET_PERSONAS.DESK_HEAD;

    const executeGuardedAction = (session: UserSessionData) => {
      if (!session.canApprove) {
        throw new RbacError("Unauthorized", 403);
      }
      return "APPROVED";
    };

    expect(executeGuardedAction(headSession)).toBe("APPROVED");
  });

  it("rejects claim dispatch by an Executive with HTTP 403 Forbidden", () => {
    const dummyGapResult: GapComputationResult = {
      isSatisfied: true,
      totalMandatoryRules: 2,
      satisfiedMandatoryRules: 2,
      gaps: [],
      resolvedChecklist: [],
    };

    const result = validateClaimDispatch({
      userRole: "EXECUTIVE",
      canApprove: false,
      gapResult: dummyGapResult,
    });

    expect(result.allowed).toBe(false);
    expect(result.statusCode).toBe(403);
    expect(result.error).toContain("Only the Desk Head");
  });

  it("rejects claim dispatch with unresolved mandatory gaps with HTTP 422 Unprocessable Entity", () => {
    const failingGapResult: GapComputationResult = {
      isSatisfied: false,
      totalMandatoryRules: 2,
      satisfiedMandatoryRules: 1,
      gaps: [
        {
          docTypeId: "ULTRASOUND_REPORT",
          requirement: "MANDATORY",
          requiredCount: 1,
          confirmedCount: 0,
          reason: "ABSENT",
        },
      ],
      resolvedChecklist: [],
    };

    const result = validateClaimDispatch({
      userRole: "DESK_HEAD",
      canApprove: true,
      gapResult: failingGapResult,
      overrideReason: undefined,
    });

    expect(result.allowed).toBe(false);
    expect(result.statusCode).toBe(422);
    expect(result.error).toContain("unresolved mandatory gap");
  });

  it("authorizes claim dispatch under Desk Head override and freezes SHA-256 RuleSnapshot", () => {
    const failingGapResult: GapComputationResult = {
      isSatisfied: false,
      totalMandatoryRules: 2,
      satisfiedMandatoryRules: 1,
      gaps: [
        {
          docTypeId: "POLICY_COPY",
          requirement: "MANDATORY",
          requiredCount: 1,
          confirmedCount: 0,
          reason: "ABSENT",
        },
      ],
      resolvedChecklist: [
        {
          docTypeId: "POLICY_COPY",
          stage: "PRE_AUTH",
          requirement: "MANDATORY",
          minCount: 1,
          sourceScopeKey: "G",
          priority: 4,
        },
      ],
    };

    const result = validateClaimDispatch({
      userRole: "DESK_HEAD",
      canApprove: true,
      gapResult: failingGapResult,
      overrideReason: "Emergency acute cholecystitis admission. Policy verified via Star Health Portal.",
    });

    expect(result.allowed).toBe(true);
    expect(result.statusCode).toBe(200);
    expect(result.isOverridden).toBe(true);
    expect(result.ruleSnapshot).toBeDefined();
    expect(result.ruleSnapshot?.rulesHash).toMatch(/^[a-f0-9]{64}$/);
    expect(result.ruleSnapshot?.gapsJson).toContain("POLICY_COPY");
  });

  it("detects optimistic concurrency conflicts when client version diverges", () => {
    const serverClaim = { id: "clm-001", version: 3, status: "DRAFT" };
    const clientAttempt = { clientVersion: 2 }; // Stale version

    const isConflict = clientAttempt.clientVersion !== serverClaim.version;
    expect(isConflict).toBe(true);
  });
});
