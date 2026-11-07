import { describe, it, expect } from "vitest";
import {
  extractDeterministically,
  extractClinicalDocument,
} from "../vision-extractor";

describe("Universal Multimodal Perception & Extraction Engine", () => {
  it("deterministically classifies ultrasound reports using master clinical keywords", () => {
    const usgBuffer = Buffer.from(
      "USG Abdomen and Pelvis: Distended gallbladder with multiple acoustic shadowing calculi. Impression: Acute cholecystitis."
    );

    const result = extractDeterministically({
      fileName: "usg_report.pdf",
      buffer: usgBuffer,
      mimeType: "application/pdf",
    });

    expect(result.suggestedDocTypeId).toBe("ULTRASOUND_REPORT");
    expect(result.lexicalScore).toBeGreaterThan(0.5);
    expect(result.compositeConfidence).toBeGreaterThanOrEqual(0.75);
    expect(result.ocrSnippet).toContain("ULTRASOUND REPORT");
  });

  it("deterministically classifies government ID proof", () => {
    const idBuffer = Buffer.from("GOVERNMENT OF INDIA - AADHAAR CARD - Unique Identification Authority");

    const result = extractDeterministically({
      fileName: "aadhaar.pdf",
      buffer: idBuffer,
      mimeType: "application/pdf",
    });

    expect(result.suggestedDocTypeId).toBe("ID_PROOF");
    expect(result.compositeConfidence).toBeGreaterThanOrEqual(0.75);
  });

  it("detects patient mismatch when extracted document text differs from claim context", () => {
    const mismatchBuffer = Buffer.from(
      "Department of Radiology. Patient: Smt. Sunita Deshmukh. Age: 62. USG Abdomen showing calculi."
    );

    const result = extractDeterministically({
      fileName: "scan.pdf",
      buffer: mismatchBuffer,
      mimeType: "application/pdf",
      claimContext: {
        patientName: "Rajendra Pawar",
        policyNumber: "POL-B-9921",
      },
    });

    expect(result.patientMismatch).toBe(true);
  });

  it("extractClinicalDocument gracefully falls back to deterministic parsing when offline", async () => {
    const testBuffer = Buffer.from("Zimmer Biomet NexGen Complete Knee Solution Lot 6410928 implant sticker copy");

    const result = await extractClinicalDocument({
      fileName: "implant.pdf",
      buffer: testBuffer,
      mimeType: "application/pdf",
    });

    expect(result.suggestedDocTypeId).toBe("IMPLANT_STICKER");
    expect(result.compositeConfidence).toBeGreaterThan(0.7);
  });
});
