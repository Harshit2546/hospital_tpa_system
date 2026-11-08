import { NextRequest, NextResponse } from "next/server";
import { INITIAL_CLAIMS } from "@/lib/mock-data";
import { stitchPreAuthDocket, DocketDocumentItem } from "@/engine/stitching/docket-stitcher";
import { PRESET_PERSONAS } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit/logger";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const resolvedParams = await params;
  const claimId = resolvedParams.id;

  const claim = INITIAL_CLAIMS.find((c) => c.id === claimId) || INITIAL_CLAIMS[0];

  const docItems: DocketDocumentItem[] = claim.documents
    .filter((d) => d.slotState === "CONFIRMED" || d.docTypeId !== null)
    .map((d) => ({
      id: d.id,
      docTypeId: d.docTypeId || "GENERAL",
      docTypeLabel: d.docTypeId?.replace(/_/g, " ") || "Supporting Document",
      fileName: d.fileName,
      documentDate: d.documentDate,
    }));

  const extractedFields = claim.preAuthFields.map((f) => ({
    label: f.label,
    value: f.value,
  }));

  const result = await stitchPreAuthDocket({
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
    authorizerName: PRESET_PERSONAS.DESK_HEAD.name,
    authorizerRole: "Insurance Desk Head",
    ruleSnapshotHash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    documents: docItems,
    extractedFields,
  });

  // Record DPDP Act Pre-Auth Docket Download Event
  recordAuditLog({
    actorName: "Insurance Payer / Reviewer",
    actorRole: "REVIEWER",
    action: "DOWNLOAD_DOCKET",
    entityType: "Claim",
    entityId: claim.id,
    claimId: claim.id,
    reason: `Downloaded official pre-authorization submission package: ${result.fileName}`,
  }).catch(() => {});

  return new NextResponse(new Uint8Array(result.buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${result.fileName}"`,
      "Content-Length": result.buffer.length.toString(),
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
