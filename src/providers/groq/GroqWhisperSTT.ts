import { z } from "zod";
import { ProviderError } from "@/application/errors";
import type { SpeechToTextProvider, TranscriptionResult } from "@/application/ports";
import { groqPostJson, type GroqHttpOptions } from "./http";

export interface GroqWhisperOptions extends GroqHttpOptions {
  model: string;
  /** ISO-639-1 hint. Leave undefined for auto-detect (needed for mixed Hindi-English). */
  language?: string;
}

/** The parts of Groq's verbose_json transcription response that we use. */
const verboseTranscriptionSchema = z.object({
  text: z.string(),
  language: z.string().optional(),
  segments: z.array(z.object({ no_speech_prob: z.number().optional() }).loose()).optional(),
});

/** Groq-hosted Whisper behind the SpeechToTextProvider port. */
export class GroqWhisperSTT implements SpeechToTextProvider {
  constructor(private readonly options: GroqWhisperOptions) {}

  async transcribe(audio: Blob, filename: string): Promise<TranscriptionResult> {
    const form = new FormData();
    form.append("file", audio, filename);
    form.append("model", this.options.model);
    form.append("response_format", "verbose_json");
    form.append("temperature", "0");
    if (this.options.language) form.append("language", this.options.language);

    const started = performance.now();
    const raw = await groqPostJson(this.options, "/audio/transcriptions", form);
    const latencyMs = Math.round(performance.now() - started);

    const parsed = verboseTranscriptionSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ProviderError("bad-response", "The speech service returned an unexpected response.");
    }
    const probabilities = (parsed.data.segments ?? [])
      .map((s) => s.no_speech_prob)
      .filter((p): p is number => typeof p === "number");

    return {
      text: parsed.data.text.trim(),
      language: parsed.data.language,
      latencyMs,
      // The most speech-like segment decides: if even that one is probably silence, nothing was said.
      noSpeechProbability: probabilities.length ? Math.min(...probabilities) : undefined,
    };
  }
}
