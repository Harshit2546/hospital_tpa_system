/**
 * Confidence Scoring (TDD Section 6.2)
 *
 * composite = w1 * model_stated_confidence + w2 * lexical_keyword_score
 * lexical = proportion of DocumentType.keywords matched in OCR text
 *
 * Thresholds:
 * >= 0.85 -> Bulk-confirmable
 * 0.75 - 0.85 -> Needs Review
 * < 0.75 -> Doctor check / Manual fallback
 */

export interface ConfidenceWeights {
  w1: number; // Weight for model stated confidence (default: 0.6)
  w2: number; // Weight for lexical keyword score (default: 0.4)
}

export type ConfidenceTier = "BULK_CONFIRMABLE" | "NEEDS_REVIEW" | "DOCTOR_OR_MANUAL";

export const DEFAULT_WEIGHTS: ConfidenceWeights = {
  w1: 0.6,
  w2: 0.4,
};

export function computeLexicalKeywordScore(ocrText: string, keywords: string[]): number {
  if (!keywords || keywords.length === 0) return 0.5; // neutral if no keywords configured
  if (!ocrText || ocrText.trim().length === 0) return 0.0;

  const lowerOcr = ocrText.toLowerCase();
  let matches = 0;

  for (const kw of keywords) {
    if (lowerOcr.includes(kw.toLowerCase())) {
      matches++;
    }
  }

  return Math.min(1.0, matches / Math.min(keywords.length, 3)); // Normalize matching up to 3 keywords
}

export function computeCompositeConfidence(
  modelConfidence: number,
  ocrText: string,
  keywords: string[],
  weights: ConfidenceWeights = DEFAULT_WEIGHTS
): {
  compositeConfidence: number;
  lexicalScore: number;
  tier: ConfidenceTier;
} {
  const lexicalScore = computeLexicalKeywordScore(ocrText, keywords);
  const compositeConfidence = Number(
    (weights.w1 * modelConfidence + weights.w2 * lexicalScore).toFixed(2)
  );

  let tier: ConfidenceTier = "DOCTOR_OR_MANUAL";
  if (compositeConfidence >= 0.85) {
    tier = "BULK_CONFIRMABLE";
  } else if (compositeConfidence >= 0.75) {
    tier = "NEEDS_REVIEW";
  } else {
    tier = "DOCTOR_OR_MANUAL";
  }

  return {
    compositeConfidence,
    lexicalScore,
    tier,
  };
}
