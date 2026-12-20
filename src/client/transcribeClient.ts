/** Browser side of /api/transcribe: uploads one recording and measures the round trip. */
import { callApi, type ApiFailure } from "./apiClient";

export interface TranscriptResult {
  ok: true;
  text: string;
  language: string | null;
  sttMs: number;
  /** Client-measured upload + transcription round trip. */
  uploadAndSttMs: number;
}

export type TranscriptFailure = ApiFailure;

export async function uploadForTranscription(
  blob: Blob,
  extension: string,
  fetchImpl: typeof fetch = fetch,
): Promise<TranscriptResult | TranscriptFailure> {
  const form = new FormData();
  form.append("audio", blob, `debrief.${extension}`);
  const result = await callApi<{ text: string; language: string | null; sttMs: number }>(
    "/api/transcribe",
    { method: "POST", body: form },
    "Transcription failed. Please try again.",
    fetchImpl,
  );
  if (!result.ok) return result;
  return { ok: true, text: result.text, language: result.language ?? null, sttMs: result.sttMs, uploadAndSttMs: result.roundTripMs };
}
