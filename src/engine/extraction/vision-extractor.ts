import { getAiClient } from "@/lib/ai/client";
import { computeCompositeConfidence } from "@/engine/confidence";

export interface ExtractionInput {
  fileName: string;
  buffer: Buffer;
  mimeType: string;
  claimContext?: {
    patientName?: string;
    policyNumber?: string;
    procedureName?: string;
  };
}

export interface ClinicalExtractionResult {
  suggestedDocTypeId: string | null;
  modelConfidence: number;
  lexicalScore: number;
  compositeConfidence: number;
  ocrSnippet: string;
  patientMismatch: boolean;
  extractedFields: {
    patientName?: string;
    policyNumber?: string;
    provisionalDiagnosis?: string;
    estimatedCost?: string;
    documentDate?: string;
  };
  rawText: string;
  usedAiModel: boolean;
}

// Master keyword dictionary for deterministic verification
const MASTER_KEYWORDS: Record<string, string[]> = {
  ULTRASOUND_REPORT: ["calculi", "cholecystitis", "gallbladder", "usg", "ultrasound", "abdomen", "calculus"],
  ID_PROOF: ["aadhaar", "pan", "voter", "identity", "government of india", "income tax department"],
  DOCTOR_NOTES: ["clinical", "notes", "complaints", "history", "dr.", "examination", "diagnosis", "admission"],
  PLATELET_REPORT: ["platelet", "cbc", "hemogram", "thrombocytopenia", "cumm", "leukocyte"],
  IMPLANT_STICKER: ["implant", "sticker", "lot", "zimmer", "knee", "prosthesis", "biomet"],
  POLICY_COPY: ["policy", "schedule", "insurance", "sum insured", "valid till", "tpa"],
};

/**
 * Deterministic fallback extractor:
 * Inspects buffer text layer and file names to classify documents when no AI runner is active.
 */
export function extractDeterministically(input: ExtractionInput): ClinicalExtractionResult {
  const textContent = input.buffer.toString("utf-8").toLowerCase() + " " + input.fileName.toLowerCase();

  let bestType: string | null = null;
  let maxKeywordMatches = 0;

  for (const [docType, keywords] of Object.entries(MASTER_KEYWORDS)) {
    const matches = keywords.filter((kw) => textContent.includes(kw.toLowerCase())).length;
    if (matches > maxKeywordMatches) {
      maxKeywordMatches = matches;
      bestType = docType;
    }
  }

  const modelConfidence = bestType ? 0.85 : 0.5;
  const keywords = bestType ? MASTER_KEYWORDS[bestType] : [];
  const { compositeConfidence, lexicalScore } = computeCompositeConfidence(
    modelConfidence,
    textContent,
    keywords
  );

  let patientMismatch = false;
  if (input.claimContext?.patientName) {
    const claimName = input.claimContext.patientName.toLowerCase();
    // If text has "patient:" or "name:" but does not contain claim name
    if (textContent.includes("patient") && !textContent.includes(claimName.split(" ")[0])) {
      patientMismatch = true;
    }
  }

  const snippet = bestType
    ? `Verified via master clinical keywords for ${bestType.replace(/_/g, " ")}.`
    : `Uploaded clinical file (${input.fileName}). Awaiting classification.`;

  return {
    suggestedDocTypeId: bestType,
    modelConfidence,
    lexicalScore,
    compositeConfidence,
    ocrSnippet: snippet,
    patientMismatch,
    extractedFields: {},
    rawText: textContent.substring(0, 500),
    usedAiModel: false,
  };
}

/**
 * Universal Multimodal Vision Extraction:
 * Sends document image to local vLLM / Ollama or cloud vision API via OpenAI protocol.
 * Falls back to deterministic extraction if the model runner is unreachable.
 */
export async function extractClinicalDocument(
  input: ExtractionInput
): Promise<ClinicalExtractionResult> {
  const modelName = process.env.AI_MODEL || "gemini-2.5-flash";

  try {
    const client = getAiClient();
    const base64Data = input.buffer.toString("base64");
    const mime = input.mimeType || "application/pdf";
    const dataUrl = `data:${mime};base64,${base64Data}`;

    const prompt = `Analyze this clinical healthcare insurance document for hospital TPA processing.
Identify the document type from this list: [ULTRASOUND_REPORT, ID_PROOF, DOCTOR_NOTES, PLATELET_REPORT, IMPLANT_STICKER, POLICY_COPY].
Extract clinical fields and return valid JSON with this exact structure:
{
  "docTypeId": "one of the list or null",
  "confidence": 0.0 to 1.0,
  "quotedSnippet": "exact short quoted text from document demonstrating the diagnosis or test",
  "patientName": "patient name if visible",
  "policyNumber": "policy number if visible",
  "provisionalDiagnosis": "diagnosis if present",
  "estimatedCost": "cost if present",
  "documentDate": "ISO date string if present"
}`;

    const response = await client.chat.completions.create({
      model: modelName,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "You are a clinical document perception system for hospital insurance desks. Output strict valid JSON.",
        },
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
    });

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error("Empty AI response content");

    const parsed = JSON.parse(content);
    const suggestedType = parsed.docTypeId || null;
    const modelConfidence = typeof parsed.confidence === "number" ? parsed.confidence : 0.85;

    // Check lexical keyword density deterministically
    const keywords = (suggestedType && MASTER_KEYWORDS[suggestedType]) || [];
    const textSample = (content + " " + input.fileName).toLowerCase();
    const { compositeConfidence, lexicalScore } = computeCompositeConfidence(
      modelConfidence,
      textSample,
      keywords
    );

    // Patient mismatch evaluation
    let patientMismatch = false;
    if (input.claimContext?.patientName && parsed.patientName) {
      const expected = input.claimContext.patientName.toLowerCase().trim();
      const found = parsed.patientName.toLowerCase().trim();
      if (!expected.includes(found) && !found.includes(expected)) {
        patientMismatch = true;
      }
    }

    return {
      suggestedDocTypeId: suggestedType,
      modelConfidence,
      lexicalScore,
      compositeConfidence,
      ocrSnippet: parsed.quotedSnippet || `Classified as ${suggestedType}`,
      patientMismatch,
      extractedFields: {
        patientName: parsed.patientName,
        policyNumber: parsed.policyNumber,
        provisionalDiagnosis: parsed.provisionalDiagnosis,
        estimatedCost: parsed.estimatedCost,
        documentDate: parsed.documentDate,
      },
      rawText: content,
      usedAiModel: true,
    };
  } catch (err: any) {
    // Graceful offline fallback: If AI runner is offline or not configured, fall back deterministically
    return extractDeterministically(input);
  }
}
