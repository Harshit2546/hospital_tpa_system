# 8. Universal OpenAI-Compatible Multimodal Perception Protocol

Date: 2026-11-07
Status: Accepted

## Context
A major operational bottleneck in cashless hospital claims processing is transcribing and categorizing unstructured clinical paperwork (e.g., ultrasound sonography reports, surgical implant barcode stickers, doctor handwritten clinical notes, government ID cards).

Different runtime environments have drastically different deployment constraints:
1. **On-premise / Local Reviewer**: May have zero external internet access or no proprietary API keys (e.g. OpenAI/Anthropic/Gemini paid tokens). They may run lightweight local LLM servers via Ollama, vLLM, or LiteLLM.
2. **Enterprise Cloud Deployment**: May run managed endpoints like Google Cloud Vertex AI (Gemini 2.5 Flash), OpenAI, or self-hosted GPU clusters on Kubernetes.
3. **Offline / Fallback Mode**: When GPU clusters or external APIs experience transient network downtime, the hospital operations desk cannot halt patient admission or emergency discharge.

Creating bespoke SDK adapters for every cloud vendor (AWS Bedrock, Google Vertex AI, Anthropic, Azure OpenAI) introduces significant dependency bloat, fragile translation layers, and high integration friction.

## Decision
We standardized the vision perception pipeline on the universal **OpenAI Chat Completions Protocol (`/v1/chat/completions`)** using the official `openai` client library:

1. **Universal Protocol Client (`src/lib/ai/client.ts`)**:
   A lightweight singleton client configured via standard environment variables:
   - `AI_BASE_URL`: The OpenAI-compatible API base URL (e.g. `http://localhost:11434/v1` for Ollama, `http://localhost:8000/v1` for vLLM, or cloud endpoints).
   - `AI_API_KEY`: The authorization bearer token (optional/mocked for local runners).
   - `AI_MODEL`: The target vision model name (e.g. `gemini-2.5-flash`, `llama3.2-vision`, `gpt-4o`).

2. **Multimodal Payload Standardization**:
   Document buffers are converted to base64 Data URLs (`data:${mimeType};base64,...`) and submitted via the standard `image_url` block under `messages[].content`.

3. **Deterministic Fail-Safe Fallback**:
   If `getAiClient()` throws, the network fails, or no API key is provided, the engine transparently invokes `extractDeterministically()` in `src/engine/extraction/vision-extractor.ts`. This extracts binary text streams and validates against our master clinical keyword dictionary (`MASTER_KEYWORDS`) with composite confidence scoring, ensuring **zero disruptions to the hospital desk**.

4. **Zero-LLM Gatekeeper Preserved**:
   The vision model is strictly confined to perception and initial field extraction. It **never** makes gating or authorization decisions. Pre-auth dispatch remains 100% deterministic in TypeScript via `src/engine/dispatch.ts`.

## Consequences

### Positive
- **Zero Friction Reviewer Evaluation**: Reviewers can run the application offline out-of-the-box without entering any API key; the system gracefully operates on deterministic extraction.
- **Universal Model Compatibility**: Switching between local vLLM, Ollama, LiteLLM, or commercial cloud vision APIs requires changing only an environment variable—no code modifications.
- **Fault-Tolerant Continuity**: The hospital desk remains operational even during ISP or GPU cluster outages.

### Negative / Trade-offs
- Local vLLM/Ollama setups require adequate local hardware (minimum 8GB VRAM) if full visual handwritten transcription is needed locally. However, the deterministic keyword fallback eliminates this as a hard requirement.
