import "server-only";
import { CardBuilder } from "@/application/card/CardBuilder";
import { DebriefService } from "@/application/debrief/DebriefService";
import type { LanguageModelProvider, SpeechToTextProvider } from "@/application/ports";
import { GroqChatLLM } from "@/providers/groq/GroqChatLLM";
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

export function createLanguageModel(config: ServerConfig): LanguageModelProvider {
  return new GroqChatLLM({
    apiKey: config.GROQ_API_KEY,
    baseUrl: config.GROQ_BASE_URL,
    model: config.LLM_MODEL,
    temperature: config.LLM_TEMPERATURE,
    reasoningEffort: config.LLM_REASONING_EFFORT,
    maxCompletionTokens: config.LLM_MAX_COMPLETION_TOKENS,
    strictSchema: config.LLM_STRICT_SCHEMA,
    timeoutMs: config.LLM_TIMEOUT_MS,
    maxRetries: config.LLM_MAX_RETRIES,
  });
}

export function createDebriefService(config: ServerConfig): DebriefService {
  return new DebriefService(createLanguageModel(config), config.MAX_FOLLOW_UP_QUESTIONS);
}

export function createCardBuilder(config: ServerConfig): CardBuilder {
  return new CardBuilder(createLanguageModel(config));
}
