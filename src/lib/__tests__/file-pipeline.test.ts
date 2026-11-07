import { describe, it, expect } from "vitest";
import {
  detectMagicBytes,
  validateUploadedDocument,
  isPdfEncrypted,
} from "../file-pipeline";

describe("File Ingestion & Security Validation Pipeline (TDD Section 5.2 & 10)", () => {
  const validPdfBuffer = Buffer.from("%PDF-1.4 simulated clinical document content");
  const validPngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const validJpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  const fakePdfBuffer = Buffer.from("MZ This is actually an executable disguised as pdf");

  it("accurately detects real MIME types from file header magic bytes", () => {
    expect(detectMagicBytes(validPdfBuffer)).toBe("application/pdf");
    expect(detectMagicBytes(validPngBuffer)).toBe("image/png");
    expect(detectMagicBytes(validJpegBuffer)).toBe("image/jpeg");
    expect(detectMagicBytes(fakePdfBuffer)).toBeNull();
  });

  it("rejects spoofed files that have invalid magic bytes with HTTP 415", () => {
    const result = validateUploadedDocument({
      fileName: "fake_medical_report.pdf",
      buffer: fakePdfBuffer,
      existingSha256InClaim: [],
    });

    expect(result.valid).toBe(false);
    expect(result.statusCode).toBe(415);
    expect(result.error).toContain("Unsupported file type");
  });

  it("rejects files exceeding the 15MB limit with HTTP 413", () => {
    const hugeBuffer = Buffer.alloc(16 * 1024 * 1024);
    hugeBuffer[0] = 0x25;
    hugeBuffer[1] = 0x50;
    hugeBuffer[2] = 0x44;
    hugeBuffer[3] = 0x46;

    const result = validateUploadedDocument({
      fileName: "huge_scan.pdf",
      buffer: hugeBuffer,
      existingSha256InClaim: [],
    });

    expect(result.valid).toBe(false);
    expect(result.statusCode).toBe(413);
    expect(result.error).toContain("15MB limit");
  });

  it("rejects duplicate documents with identical SHA-256 hashes within the same claim (HTTP 409)", () => {
    const initialUpload = validateUploadedDocument({
      fileName: "report.pdf",
      buffer: validPdfBuffer,
      existingSha256InClaim: [],
    });
    expect(initialUpload.valid).toBe(true);
    const existingHash = initialUpload.sha256!;

    const duplicateUpload = validateUploadedDocument({
      fileName: "report_copy.pdf",
      buffer: validPdfBuffer,
      existingSha256InClaim: [existingHash],
    });

    expect(duplicateUpload.valid).toBe(false);
    expect(duplicateUpload.statusCode).toBe(409);
    expect(duplicateUpload.error).toContain("Duplicate file");
  });

  it("detects password-protected PDFs and flags needsPassword with HTTP 400", () => {
    const encryptedPdfBuffer = Buffer.from(
      "%PDF-1.4 ... /Encrypt 12 0 R /Filter /Standard ..."
    );

    expect(isPdfEncrypted(encryptedPdfBuffer)).toBe(true);

    const result = validateUploadedDocument({
      fileName: "encrypted_report.pdf",
      buffer: encryptedPdfBuffer,
      existingSha256InClaim: [],
    });

    expect(result.valid).toBe(false);
    expect(result.statusCode).toBe(400);
    expect(result.needsPassword).toBe(true);
    expect(result.error).toContain("Password-protected PDF");
  });

  it("allows authentic valid files and returns detected MIME type and SHA-256 digest", () => {
    const result = validateUploadedDocument({
      fileName: "valid_usg.pdf",
      buffer: validPdfBuffer,
      existingSha256InClaim: [],
    });

    expect(result.valid).toBe(true);
    expect(result.statusCode).toBe(200);
    expect(result.detectedMimeType).toBe("application/pdf");
    expect(result.sha256).toHaveLength(64);
  });
});
