/** Browser side of /api/transcribe: uploads one recording and measures the round trip. */

export interface TranscriptResult {
  ok: true;
  text: string;
  language: string | null;
  sttMs: number;
  /** Client-measured upload + transcription round trip. */
  uploadAndSttMs: number;
}

export interface TranscriptFailure {
  ok: false;
  code: string;
  message: string;
  retryable: boolean;
}

export async function uploadForTranscription(
  blob: Blob,
  extension: string,
  fetchImpl: typeof fetch = fetch,
): Promise<TranscriptResult | TranscriptFailure> {
  const form = new FormData();
  form.append("audio", blob, `debrief.${extension}`);
  const started = performance.now();

  let response: Response;
  try {
    response = await fetchImpl("/api/transcribe", { method: "POST", body: form });
  } catch {
    return { ok: false, code: "NETWORK", message: "No connection. Check your signal and try again.", retryable: true };
  }
  const uploadAndSttMs = Math.round(performance.now() - started);

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { ok: false, code: "BAD_RESPONSE", message: "The server sent an unreadable reply. Please try again.", retryable: true };
  }

  if (!response.ok) {
    const b = body as Partial<TranscriptFailure> & { error?: string };
    return {
      ok: false,
      code: b.error ?? `HTTP_${response.status}`,
      message: typeof b.message === "string" ? b.message : "Transcription failed. Please try again.",
      retryable: b.retryable ?? true,
    };
  }
  const b = body as { text: string; language: string | null; sttMs: number };
  return { ok: true, text: b.text, language: b.language, sttMs: b.sttMs, uploadAndSttMs };
}
