import { describe, expect, it } from "vitest";
import { EmptyTranscriptError } from "@/application/errors";
import type { SpeechToTextProvider, TranscriptionResult } from "@/application/ports";
import { transcribeTurn } from "@/application/transcribeTurn";

const stt = (result: TranscriptionResult): SpeechToTextProvider => ({ transcribe: async () => result });
const audio = new Blob(["x"]);

describe("transcribeTurn", () => {
  it("returns a normal transcript", async () => {
    await expect(transcribeTurn(stt({ text: "They asked for a quote.", latencyMs: 300, noSpeechProbability: 0.01 }), audio, "a.webm")).resolves.toMatchObject({
      text: "They asked for a quote.",
    });
  });

  it("rejects blank and whitespace-only transcripts", async () => {
    await expect(transcribeTurn(stt({ text: "", latencyMs: 1 }), audio, "a.webm")).rejects.toEqual(new EmptyTranscriptError("blank"));
    await expect(transcribeTurn(stt({ text: "  \n ", latencyMs: 1 }), audio, "a.webm")).rejects.toBeInstanceOf(EmptyTranscriptError);
  });

  it("rejects Whisper's 'words from silence' hallucinations using the no-speech probability", async () => {
    await expect(transcribeTurn(stt({ text: "Thank you.", latencyMs: 1, noSpeechProbability: 0.93 }), audio, "a.webm")).rejects.toEqual(
      new EmptyTranscriptError("no-speech"),
    );
  });

  it("keeps the transcript when the provider gives no probability", async () => {
    await expect(transcribeTurn(stt({ text: "Haan theek hai", latencyMs: 1 }), audio, "a.webm")).resolves.toMatchObject({ text: "Haan theek hai" });
  });
});
