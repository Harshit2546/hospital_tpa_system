"use server";

import { validateUploadedDocument, MAX_FILE_SIZE_BYTES } from "@/lib/file-pipeline";
import { ClaimDoc } from "@/lib/mock-data";
import { storage } from "@/lib/storage";

export interface UploadActionResult {
  success: boolean;
  statusCode: number;
  document?: ClaimDoc;
  error?: string;
  needsPassword?: boolean;
}

export async function uploadDocumentAction(
  claimId: string,
  existingSha256InClaim: string[],
  formData: FormData
): Promise<UploadActionResult> {
  const file = formData.get("file") as File | null;
  if (!file) {
    return {
      success: false,
      statusCode: 400,
      error: "No file provided in upload request.",
    };
  }

  // Convert Web File stream to Node Buffer for secure inspection
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // Execute deterministic security pipeline (size, magic bytes, sha-256 deduplication, encryption)
  const validation = validateUploadedDocument({
    fileName: file.name,
    buffer,
    existingSha256InClaim,
    maxSizeBytes: MAX_FILE_SIZE_BYTES,
  });

  if (!validation.valid) {
    return {
      success: false,
      statusCode: validation.statusCode,
      error: validation.error,
      needsPassword: validation.needsPassword,
    };
  }

  // Generate newly ingested ClaimDoc in UNSORTED state (Zero-LLM Gatekeeper rule)
  const docId = `doc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const fileKey = `${docId}_${file.name}`;

  // Persist raw authentic binary bytes to storage provider (zero reviewer credentials required)
  await storage.put(fileKey, buffer, validation.detectedMimeType!);

  const newDoc: ClaimDoc = {
    id: docId,
    claimId,
    docTypeId: null,
    fileName: file.name,
    fileSize: file.size,
    mimeType: validation.detectedMimeType!,
    sha256: validation.sha256!,
    documentDate: new Date().toISOString(),
    slotState: "UNSORTED",
    compositeConfidence: 0.7, // Baseline manual upload confidence
    modelConfidence: 0.7,
    lexicalScore: 0.7,
    ocrSnippet: `Uploaded file (${validation.detectedMimeType}). Awaiting slot assignment.`,
    pageNumber: 1,
    fileUrl: `/api/documents/${docId}/view`,
  };

  return {
    success: true,
    statusCode: 200,
    document: newDoc,
  };
}
