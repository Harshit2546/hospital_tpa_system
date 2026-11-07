import crypto from "crypto";

export type AllowedMimeType = "application/pdf" | "image/png" | "image/jpeg";

export interface FileValidationInput {
  fileName: string;
  buffer: Buffer;
  existingSha256InClaim: string[];
  maxSizeBytes?: number;
}

export interface FileValidationResult {
  valid: boolean;
  statusCode: 200 | 400 | 409 | 413 | 415;
  detectedMimeType?: AllowedMimeType;
  sha256?: string;
  error?: string;
  needsPassword?: boolean;
}

export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 Megabytes

/**
 * Detects the real MIME type from the file's magic bytes (first few bytes).
 */
export function detectMagicBytes(buffer: Buffer): AllowedMimeType | null {
  if (buffer.length < 4) return null;

  // PDF check: starts with "%PDF" (0x25, 0x50, 0x44, 0x46)
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return "application/pdf";
  }

  // PNG check: 0x89, 0x50, 0x4E, 0x47
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }

  // JPEG check: 0xFF, 0xD8, 0xFF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  return null;
}

/**
 * Checks if a PDF buffer is password-protected by inspecting encryption markers.
 */
export function isPdfEncrypted(buffer: Buffer): boolean {
  const content = buffer.toString("binary");
  return content.includes("/Encrypt");
}

/**
 * Full ingestion validation pipeline (TDD Section 5.2):
 * 1. Size cap check (reject > 15MB with HTTP 413)
 * 2. Magic-byte verification (reject invalid types with HTTP 415)
 * 3. SHA-256 duplicate check (reject duplicates in same claim with HTTP 409)
 * 4. Password-protection detection (flag NEEDS_PASSWORD with HTTP 400)
 */
export function validateUploadedDocument(
  input: FileValidationInput
): FileValidationResult {
  const {
    buffer,
    existingSha256InClaim,
    maxSizeBytes = MAX_FILE_SIZE_BYTES,
  } = input;

  // 1. Size limit
  if (buffer.length > maxSizeBytes) {
    return {
      valid: false,
      statusCode: 413,
      error: `File size exceeds the 15MB limit (received ${(buffer.length / (1024 * 1024)).toFixed(1)}MB).`,
    };
  }

  // 2. Magic-byte inspection
  const detectedMimeType = detectMagicBytes(buffer);
  if (!detectedMimeType) {
    return {
      valid: false,
      statusCode: 415,
      error: "Unsupported file type. Only authentic PDF, PNG, and JPEG documents are permitted.",
    };
  }

  // 3. Compute SHA-256 hash
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");

  // Duplicate check within same claim
  if (existingSha256InClaim.includes(sha256)) {
    return {
      valid: false,
      statusCode: 409,
      sha256,
      error: "Duplicate file: An identical document with this exact content already exists in this claim.",
    };
  }

  // 4. Password-protected PDF detection
  if (detectedMimeType === "application/pdf" && isPdfEncrypted(buffer)) {
    return {
      valid: false,
      statusCode: 400,
      sha256,
      detectedMimeType,
      needsPassword: true,
      error: "Password-protected PDF detected. Please provide an unlocked document.",
    };
  }

  // File passed all security gates
  return {
    valid: true,
    statusCode: 200,
    detectedMimeType,
    sha256,
  };
}
