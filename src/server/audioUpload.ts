/**
 * Validation of the uploaded debrief audio at the API boundary. Pure and testable: no I/O.
 * Audio is only held in memory for the length of the request and is never stored.
 */

export const ALLOWED_AUDIO_EXTENSIONS = ["webm", "mp4", "m4a", "ogg", "wav", "mp3"] as const;
export type AudioExtension = (typeof ALLOWED_AUDIO_EXTENSIONS)[number];

export type UploadProblem =
  | { status: 400; code: "NO_AUDIO"; message: string }
  | { status: 413; code: "AUDIO_TOO_LARGE"; message: string }
  | { status: 415; code: "UNSUPPORTED_AUDIO"; message: string }
  | { status: 422; code: "EMPTY_AUDIO"; message: string };

export type ValidatedUpload = { ok: true; audio: Blob; filename: string } | { ok: false; problem: UploadProblem };

const MIN_BYTES = 1_000; // a valid recording of ≥0.5 s is always larger than this

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
}

function isAllowed(ext: string): ext is AudioExtension {
  return (ALLOWED_AUDIO_EXTENSIONS as readonly string[]).includes(ext);
}

export function validateAudioUpload(value: FormDataEntryValue | null, maxBytes: number): ValidatedUpload {
  if (!value || typeof value === "string") {
    return { ok: false, problem: { status: 400, code: "NO_AUDIO", message: "No audio file was uploaded." } };
  }
  const file = value as File;
  const ext = extensionOf(file.name ?? "");
  if (!isAllowed(ext)) {
    return {
      ok: false,
      problem: { status: 415, code: "UNSUPPORTED_AUDIO", message: `Unsupported audio format ".${ext || "?"}". Use webm, mp4, m4a, ogg, wav or mp3.` },
    };
  }
  if (file.size > maxBytes) {
    return {
      ok: false,
      problem: { status: 413, code: "AUDIO_TOO_LARGE", message: `The recording is too large (${Math.round(file.size / 1_000_000)} MB). Keep each answer under 2 minutes.` },
    };
  }
  if (file.size < MIN_BYTES) {
    return { ok: false, problem: { status: 422, code: "EMPTY_AUDIO", message: "The recording was empty. Please record again." } };
  }
  // Normalise the name: never forward the client's filename to the provider.
  return { ok: true, audio: file, filename: `debrief.${ext}` };
}
