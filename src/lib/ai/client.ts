import OpenAI from "openai";

/**
 * Universal OpenAI-compatible AI Client
 * Connects transparently to:
 * - Local vLLM (http://localhost:8000/v1)
 * - Local Ollama (http://localhost:11434/v1)
 * - LiteLLM Proxy (http://localhost:4000/v1)
 * - Cloud Gemini (https://generativelanguage.googleapis.com/v1beta/openai/)
 * - Cloud OpenAI / OpenRouter
 */
let cachedClient: OpenAI | null = null;

export function getAiClient(): OpenAI {
  if (cachedClient) return cachedClient;

  const baseURL =
    process.env.AI_BASE_URL ||
    process.env.OPENAI_BASE_URL ||
    "https://generativelanguage.googleapis.com/v1beta/openai/";

  const apiKey =
    process.env.AI_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    "dummy-key-for-local-runner";

  cachedClient = new OpenAI({
    baseURL,
    apiKey,
    timeout: 8000, // 8-second timeout for snappy perception
    maxRetries: 1,
  });

  return cachedClient;
}
