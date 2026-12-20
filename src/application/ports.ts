/**
 * Ports (dependency inversion, ARCHITECTURE.md §2).
 * The application layer depends only on these interfaces. Concrete vendors live in src/providers/.
 */

export interface TranscriptionResult {
  text: string;
  /** Language reported by the provider, if any (e.g. "english", "hindi"). */
  language?: string;
  /** Provider call duration measured on the server. */
  latencyMs: number;
  /** 0..1: how likely the audio contained no speech (lowest across segments), if the provider reports it. */
  noSpeechProbability?: number;
}

export interface SpeechToTextProvider {
  transcribe(audio: Blob, filename: string): Promise<TranscriptionResult>;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface StructuredCompletionRequest {
  messages: ChatMessage[];
  /** JSON Schema for strict structured output. */
  jsonSchema: { name: string; schema: Record<string, unknown> };
}

export interface StructuredCompletionResult {
  /** Raw parsed JSON. The caller validates it with Zod (never trust model output). */
  data: unknown;
  latencyMs: number;
  model: string;
}

export interface LanguageModelProvider {
  completeStructured(request: StructuredCompletionRequest): Promise<StructuredCompletionResult>;
}

/** Browser-side port; implemented in src/client/. */
export interface TextToSpeechProvider {
  /** Resolves when speech starts (for ttsStartMs) and exposes completion. */
  speak(text: string, language: "en" | "hi" | "hinglish"): Promise<{ startedAfterMs: number; done: Promise<void> }>;
  cancel(): void;
  isAvailable(): boolean;
}
