import { describe, it, expect } from "vitest";
import { stitchPreAuthDocket, DocketStitchInput } from "../docket-stitcher";
import { PDFDocument } from "pdf-lib";
import { storage } from "@/lib/storage";

async function createSinglePagePdfBuffer(text: string): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([500, 700]);
  page.drawText(text, { x: 50, y: 650 });
  const bytes = await doc.save();
  return Buffer.from(bytes);
}

describe("Phase 4: Pre-Auth PDF Docket Stitcher", () => {
  it("compiles an official clinical cover sheet and merges source PDFs in checklist order", async () => {
    const doc1Buffer = await createSinglePagePdfBuffer("Govt ID Proof - Aadhaar Card verified");
    const doc2Buffer = await createSinglePagePdfBuffer("Treating Doctor Clinical History Notes");

    const input: DocketStitchInput = {
      claimId: "clm-test-001",
      claimNumber: "CLM-3381",
      patientName: "Rajendra Pawar",
      patientAge: 54,
      patientGender: "Male",
      policyNumber: "POL-STAR-8812",
      memberId: "MEM-99218",
      payerName: "Star Health & Allied Insurance",
      procedureName: "Laparoscopic Cholecystectomy",
      benchmarkCost: 75000,
      authorizerName: "Ramesh Iyer",
      authorizerRole: "Insurance Desk Head",
      ruleSnapshotHash: "a1b2c3d4e5f67890a1b2c3d4e5f67890a1b2c3d4e5f67890a1b2c3d4e5f67890",
      documents: [
        {
          id: "doc-id-1",
          docTypeId: "ID_PROOF",
          docTypeLabel: "Government ID Proof",
          fileName: "aadhaar_card.pdf",
          documentDate: "2026-11-01",
          buffer: doc1Buffer,
        },
        {
          id: "doc-notes-2",
          docTypeId: "DOCTOR_NOTES",
          docTypeLabel: "Treating Doctor Notes",
          fileName: "clinical_notes.pdf",
          documentDate: "2026-11-02",
          buffer: doc2Buffer,
        },
      ],
      extractedFields: [
        { label: "Provisional Diagnosis", value: "Acute Cholecystitis with Calculi" },
        { label: "Estimated Length of Stay", value: "3 Days" },
      ],
    };

    const result = await stitchPreAuthDocket(input);

    expect(result.claimId).toBe("clm-test-001");
    expect(result.fileName).toBe("CLM-3381_PreAuth_Docket.pdf");
    // Expected: 1 Cover Sheet + 2 source document pages = 3 total pages
    expect(result.pageCount).toBe(3);
    expect(result.buffer.length).toBeGreaterThan(1000);

    // Verify valid PDF magic header (%PDF-)
    const header = result.buffer.subarray(0, 5).toString("utf-8");
    expect(header).toBe("%PDF-");
  });

  it("computes a valid cryptographic SHA-256 checksum for the stitched docket", async () => {
    const docBuffer = await createSinglePagePdfBuffer("Ultrasound Scan Report");

    const input: DocketStitchInput = {
      claimId: "clm-test-002",
      claimNumber: "CLM-3382",
      patientName: "Sunita Deshmukh",
      patientAge: 62,
      patientGender: "Female",
      policyNumber: "POL-HDFC-9912",
      memberId: "MEM-4412",
      payerName: "HDFC ERGO Health",
      procedureName: "Total Knee Replacement",
      benchmarkCost: 185000,
      authorizerName: "Ramesh Iyer",
      authorizerRole: "Insurance Desk Head",
      ruleSnapshotHash: "deadbeefcafebabe1234567890abcdefdeadbeefcafebabe1234567890abcdef",
      documents: [
        {
          id: "doc-usg-1",
          docTypeId: "ULTRASOUND_REPORT",
          docTypeLabel: "Ultrasound Abdomen",
          fileName: "usg.pdf",
          documentDate: "2026-11-05",
          buffer: docBuffer,
        },
      ],
    };

    const result = await stitchPreAuthDocket(input);

    expect(result.sha256).toMatch(/^[a-f0-9]{64}$/);
  });

  it("persists the stitched docket into the Storage Adapter", async () => {
    const docBuffer = await createSinglePagePdfBuffer("Insurance Policy Schedule Copy");

    const input: DocketStitchInput = {
      claimId: "clm-test-003",
      claimNumber: "CLM-3385",
      patientName: "Imran Shaikh",
      patientAge: 38,
      patientGender: "Male",
      policyNumber: "POL-ICICI-1102",
      memberId: "MEM-7719",
      payerName: "ICICI Lombard",
      procedureName: "Dengue Fever Management",
      benchmarkCost: 45000,
      authorizerName: "Ramesh Iyer",
      authorizerRole: "Insurance Desk Head",
      ruleSnapshotHash: "feedface12345678feedface12345678feedface12345678feedface12345678",
      documents: [
        {
          id: "doc-pol-1",
          docTypeId: "POLICY_COPY",
          docTypeLabel: "Policy Schedule",
          fileName: "policy.pdf",
          documentDate: "2026-11-06",
          buffer: docBuffer,
        },
      ],
    };

    const result = await stitchPreAuthDocket(input);

    // Verify stored key in storage adapter
    const stored = await storage.get(`dockets/clm-test-003/CLM-3385_PreAuth_Docket.pdf`);
    expect(stored.mimeType).toBe("application/pdf");
    expect(stored.buffer.length).toBe(result.buffer.length);
  });
});
