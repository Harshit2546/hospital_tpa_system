# ADR 0005: Hybrid Confidence Scoring & Gated Bulk Confirmation

## Status
Accepted

## Context
Commercial hosted vision models do not reliably expose calibrated token log-probabilities for unstructured documents. Relying solely on raw LLM self-reported confidence for automatic or bulk confirmation risks misclassifying critical medical records (e.g. misfiling an ECG as an Ultrasound).

We needed an honest, verifiable confidence calculation to govern when documents can be bulk-confirmed versus when manual human review is mandatory.

## Decision
We implemented a **two-factor hybrid composite confidence formula**:
$$\text{compositeConfidence} = (0.6 \times \text{model\_stated\_confidence}) + (0.4 \times \text{lexical\_keyword\_score})$$

Where `lexical_keyword_score` measures the density of master keywords defined on `DocumentType` (e.g. `["usg", "calculi", "gallbladder"]`) found in the raw OCR text.

### Gated Operational Boundaries:
- **$\ge 0.85$ (Bulk-Confirmable)**: Eligible for single-click executive bulk confirmation.
- **$0.75 - 0.84$ (Needs Review)**: Requires human visual review of the snippet and slot.
- **$< 0.75$ (Doctor / Manual Fallback)**: Flagged for manual drag-and-drop or treating physician mobile verification.

## Rationale
- Combines multimodal semantic recognition with deterministic lexical evidence.
- Prevents alert fatigue on clean digital reports (PAN cards, computerized lab results) while forcing scrutiny on low-confidence handwritten notes.

## Consequences
- Requires keyword dictionaries defined on `DocumentType` records.
- Eliminates silent AI classification failures.
