import "server-only";
import type { SpeechToTextProvider } from "@/application/ports";
import { GroqWhisperSTT } from "@/providers/groq/GroqWhisperSTT";
import type { ServerConfig } from "./config";

/** Composition root: the only place that knows which vendor implements each port. */
export function createSpeechToText(config: ServerConfig): SpeechToTextProvider {
  return new GroqWhisperSTT({
    apiKey: config.GROQ_API_KEY,
    baseUrl: config.GROQ_BASE_URL,
    model: config.STT_MODEL,
    language: config.STT_LANGUAGE,
    timeoutMs: config.STT_TIMEOUT_MS,
    maxRetries: config.STT_MAX_RETRIES,
  });
}
