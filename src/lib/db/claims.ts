import { prisma } from "@/lib/prisma";
import { MockClaim, INITIAL_CLAIMS } from "@/lib/mock-data";

export interface DatabaseStatus {
  isLive: boolean;
  latencyMs?: number;
  error?: string;
}

/**
 * Probes the PostgreSQL database connectivity via an ultralight query.
 */
export async function checkDatabaseStatus(): Promise<DatabaseStatus> {
  const start = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { isLive: true, latencyMs: Date.now() - start };
  } catch (err: any) {
    return {
      isLive: false,
      error: err?.message || "PostgreSQL database is offline or unreachable.",
    };
  }
}

/**
 * Fetches claims from PostgreSQL; falls back with isLive=false if database is unreachable.
 */
export async function getClaims(): Promise<{ claims: MockClaim[]; isLive: boolean }> {
  try {
    const claims = await prisma.claim.findMany({
      include: {
        patient: true,
        payer: true,
        procedure: true,
        documents: true,
        fields: true,
        clocks: true,
        queries: true,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!claims || claims.length === 0) {
      return { claims: INITIAL_CLAIMS, isLive: true };
    }

    const mappedClaims: MockClaim[] = claims.map((c) => ({
      id: c.id,
      claimNumber: c.claimNo,
      patientName: c.patient.name,
      patientAge: c.patient.age,
      patientGender: c.patient.gender,
      policyNumber: c.patient.policyNumber,
      memberId: c.patient.memberId || "",
      payerName: c.payer.name,
      payerType: c.payer.type as "TPA" | "INSURER",
      procedureName: c.procedure.name,
      category: c.procedure.category as "SURGICAL" | "MEDICAL",
      benchmarkCost: c.procedure.benchmarkCost,
      stage: c.stage as any,
      status: c.status as any,
      reviewState: c.reviewState as any,
      lockedById: c.lockedById,
      lockedByName: null,
      lockExpiresAt: c.lockExpiresAt?.toISOString() || null,
      version: c.version,
      documents: c.documents.map((d) => ({
        id: d.id,
        claimId: d.claimId,
        fileName: d.fileName,
        fileSize: d.sizeBytes,
        mimeType: d.mimeType,
        docTypeId: d.slotTypeId,
        slotState: d.slotState as any,
        compositeConfidence: d.compositeConfidence || 0.85,
        documentDate: d.documentDate?.toISOString() || d.uploadedAt.toISOString(),
        sha256: d.sha256,
        fileUrl: `/api/documents/${d.id}/view`,
      })),
      preAuthFields: c.fields.map((f) => ({
        id: f.id,
        fieldKey: f.fieldKey,
        label: f.fieldKey.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
        value: f.value,
        snippet: f.snippet || "",
        pageNumber: f.pageNum || 1,
        confidence: f.confidence || 0.9,
        status: f.status as any,
      })),
      query: c.queries && c.queries.length > 0 ? {
        id: c.queries[0].id,
        claimId: c.queries[0].claimId,
        rawBody: c.queries[0].rawBody,
        aiSummary: c.queries[0].aiSummary || "",
        requestedDocs: [],
        deadlineAt: c.queries[0].deadlineAt.toISOString(),
        state: c.queries[0].state as any,
      } : undefined,
    }));

    return { claims: mappedClaims, isLive: true };
  } catch {
    return { claims: INITIAL_CLAIMS, isLive: false };
  }
}

/**
 * Fetches a single claim by ID with full relations.
 */
export async function getClaimById(
  claimId: string
): Promise<{ claim: MockClaim | null; isLive: boolean }> {
  const result = await getClaims();
  const claim = result.claims.find((c) => c.id === claimId) || null;
  return { claim, isLive: result.isLive };
}
