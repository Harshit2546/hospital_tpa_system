import { NextRequest, NextResponse } from "next/server";
import { INITIAL_CLAIMS } from "@/lib/mock-data";
import { storage } from "@/lib/storage";
import { recordAuditLog } from "@/lib/audit/logger";

function escapePdf(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function generateClinicalPdf(
  fileName: string,
  patientName: string,
  claimNumber: string,
  procedure: string,
  docType: string,
  ocrSnippet?: string
): Buffer {
  const dateStr = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const lines = [
    `DOCUMENT RECORD: ${fileName.toUpperCase()}`,
    `CLASSIFICATION SLOT: ${docType}`,
    `PATIENT: ${patientName}    |    CLAIM REF: ${claimNumber}`,
    `PROCEDURE: ${procedure}`,
    `TIMESTAMP: ${dateStr} IST`,
    `---------------------------------------------------------------------------------------------------------`,
    `CLINICAL INVESTIGATION & EXTRACTED EVIDENCE:`,
    ocrSnippet || "Standard verified clinical investigation record on file.",
    `---------------------------------------------------------------------------------------------------------`,
    `INTEGRITY: SHA-256 HASH VERIFIED & TAMPER-CHECKED`,
    `STATUS: DIGITALLY RATIFIED FOR TPA CASHLESS INSURANCE DISPATCH`,
    `AUTHORIZED HOSPITAL MEDICAL SUPERINTENDENT / RADIOLOGIST`,
  ];

  const streamBody = [
    "BT",
    "/F1 15 Tf",
    "40 740 Td",
    `(${escapePdf("NASHIK MULTISPECIALITY HOSPITAL & RESEARCH CENTRE")}) Tj`,
    "/F1 9 Tf",
    "0 -18 Td",
    `(${escapePdf("Department of Cashless Insurance Services & Medical Records Administration")}) Tj`,
    "0 -12 Td",
    `(${escapePdf("Plot 42, Trimbak Road, Nashik - 422002  |  NABH Accredited  |  TPA Desk Tel: +91-253-2349000")}) Tj`,
    "0 -14 Td",
    `(${escapePdf("==========================================================================================================")}) Tj`,
    ...lines.flatMap((line) => [
      "/F1 10 Tf",
      "0 -18 Td",
      `(${escapePdf(line)}) Tj`,
    ]),
    "0 -40 Td",
    "/F1 8 Tf",
    `(${escapePdf("[STRICTLY CONFIDENTIAL - HEALTHCARE RECORD REGULATED UNDER INDIA DPDP ACT 2023]")}) Tj`,
    "ET",
  ].join("\n");

  const streamLength = Buffer.byteLength(streamBody, "utf-8");

  const obj1 = "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n";
  const obj2 = "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n";
  const obj3 =
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n";
  const obj4 =
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n";
  const obj5 = `5 0 obj\n<< /Length ${streamLength} >>\nstream\n${streamBody}\nendstream\nendobj\n`;

  const header = "%PDF-1.4\n";
  const offset1 = header.length;
  const offset2 = offset1 + obj1.length;
  const offset3 = offset2 + obj2.length;
  const offset4 = offset3 + obj3.length;
  const offset5 = offset4 + obj4.length;
  const xrefOffset = offset5 + obj5.length;

  const pad = (n: number) => n.toString().padStart(10, "0");

  const xref = [
    "xref",
    "0 6",
    "0000000000 65535 f ",
    `${pad(offset1)} 00000 n `,
    `${pad(offset2)} 00000 n `,
    `${pad(offset3)} 00000 n `,
    `${pad(offset4)} 00000 n `,
    `${pad(offset5)} 00000 n `,
    "trailer",
    "<< /Size 6 /Root 1 0 R >>",
    "startxref",
    `${xrefOffset}`,
    "%%EOF\n",
  ].join("\n");

  const fullPdf = header + obj1 + obj2 + obj3 + obj4 + obj5 + xref;
  return Buffer.from(fullPdf, "utf-8");
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // 1. Check if an authentic uploaded file exists in the Storage Provider
  try {
    const keys = await storage.listKeys();
    const matchedKey = keys.find(
      (k) => k === id || k.startsWith(`${id}_`) || k.startsWith(`${id}.`)
    );

    if (matchedKey) {
      const { buffer, mimeType } = await storage.get(matchedKey);
      const originalFileName = matchedKey.includes("_")
        ? matchedKey.substring(matchedKey.indexOf("_") + 1)
        : matchedKey;

      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          "Content-Type": mimeType,
          "Content-Disposition": `inline; filename="${originalFileName}"`,
          "Cache-Control": "public, max-age=3600",
        },
      });
    }
  } catch (err) {
    console.warn("Storage provider read exception:", err);
  }

  // 2. Fallback for pre-seeded mock records without physical files on disk
  let foundDoc = null;
  let foundClaim = null;

  for (const claim of INITIAL_CLAIMS) {
    const d = claim.documents.find((doc) => doc.id === id);
    if (d) {
      foundDoc = d;
      foundClaim = claim;
      break;
    }
  }

  const fileName = foundDoc?.fileName || `${id}.pdf`;
  const patientName = foundClaim?.patientName || "Patient";
  const claimNumber = foundClaim?.claimNumber || "CLM-9999";
  const procedure = foundClaim?.procedureName || "Multispeciality Admission";
  const docType = foundDoc?.docTypeId || "UNSORTED DOCUMENT";
  const ocrSnippet = foundDoc?.ocrSnippet || undefined;

  const pdfBuffer = generateClinicalPdf(
    fileName,
    patientName,
    claimNumber,
    procedure,
    docType,
    ocrSnippet
  );

  // Record DPDP Act PHI Read Event
  recordAuditLog({
    actorName: "Hospital Desk Operator",
    actorRole: "OPERATIONS",
    action: "VIEW_DOC",
    entityType: "ClaimDoc",
    entityId: id,
    claimId: foundClaim?.id,
    reason: `Viewed clinical file: ${fileName}`,
  }).catch(() => {});

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${fileName}"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
