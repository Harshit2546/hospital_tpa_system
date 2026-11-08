"use server";

import { validateUploadedDocument, MAX_FILE_SIZE_BYTES } from "@/lib/file-pipeline";
import { ClaimDoc } from "@/lib/mock-data";
import { storage } from "@/lib/storage";
import { extractClinicalDocument } from "@/engine/extraction/vision-extractor";
import { requireAuth, RbacError } from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/audit/logger";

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
  // 1. Enforce Server-Side RBAC: Desk staff only
  let session;
  try {
    session = await requireAuth({ allowedRoles: ["EXECUTIVE", "DESK_HEAD"] });
  } catch (err) {
    if (err instanceof RbacError) {
      return { success: false, statusCode: err.statusCode, error: err.message };
    }
    return { success: false, statusCode: 403, error: "Unauthorized operation." };
  }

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

  // Execute universal multimodal perception (Local vLLM / Ollama or Cloud with fallback)
  const extraction = await extractClinicalDocument({
    fileName: file.name,
    buffer,
    mimeType: validation.detectedMimeType!,
  });

  const newDoc: ClaimDoc = {
    id: docId,
    claimId,
    docTypeId: extraction.suggestedDocTypeId,
    fileName: file.name,
    fileSize: file.size,
    mimeType: validation.detectedMimeType!,
    sha256: validation.sha256!,
    documentDate: extraction.extractedFields.documentDate || new Date().toISOString(),
    slotState: extraction.suggestedDocTypeId ? "AI_SUGGESTED" : "UNSORTED",
    compositeConfidence: extraction.compositeConfidence,
    modelConfidence: extraction.modelConfidence,
    lexicalScore: extraction.lexicalScore,
    patientMismatch: extraction.patientMismatch,
    ocrSnippet: extraction.ocrSnippet,
    pageNumber: 1,
    fileUrl: `/api/documents/${docId}/view`,
  };

  // Record DPDP Act Audit Event
  await recordAuditLog({
    actorId: session.userId,
    actorName: session.name,
    actorRole: session.role,
    action: "UPLOAD_DOC",
    entityType: "ClaimDoc",
    entityId: docId,
    claimId,
    after: {
      fileName: file.name,
      fileSize: file.size,
      mimeType: validation.detectedMimeType,
      sha256: validation.sha256,
      suggestedDocTypeId: extraction.suggestedDocTypeId,
    },
    reason: `Document uploaded and classified as ${extraction.suggestedDocTypeId || "UNSORTED"}`,
  });

  return {
    success: true,
    statusCode: 200,
    document: newDoc,
  };
}
