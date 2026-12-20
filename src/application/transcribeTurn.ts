import { EmptyTranscriptError } from "./errors";
import type { SpeechToTextProvider, TranscriptionResult } from "./ports";

/** Whisper can "hear" words in silence; above this no-speech probability we treat the turn as empty. */
export const NO_SPEECH_THRESHOLD = 0.8;

/**
 * Transcribe one debrief turn. Rejects blank results and probable silence, so a hallucinated
 * "Thank you." never becomes part of the rep's account.
 */
export async function transcribeTurn(
  stt: SpeechToTextProvider,
  audio: Blob,
  filename: string,
): Promise<TranscriptionResult> {
  const result = await stt.transcribe(audio, filename);
  if (result.text.trim() === "") throw new EmptyTranscriptError("blank");
  if (result.noSpeechProbability !== undefined && result.noSpeechProbability > NO_SPEECH_THRESHOLD) {
    throw new EmptyTranscriptError("no-speech");
  }
  return result;
}
