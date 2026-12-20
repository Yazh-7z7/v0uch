/**
 * Recording format negotiation. Chrome/Android record webm/opus, iOS Safari records mp4/AAC.
 * Groq Whisper accepts flac, mp3, mp4, mpeg, mpga, m4a, ogg, wav and webm, and identifies the
 * format by file extension, so the upload filename must match the actual container.
 */

export interface RecordingFormat {
  /** Value passed to MediaRecorder ("" = let the browser choose). */
  mimeType: string;
  extension: "webm" | "mp4" | "ogg" | "wav";
}

const CANDIDATES: RecordingFormat[] = [
  { mimeType: "audio/webm;codecs=opus", extension: "webm" },
  { mimeType: "audio/webm", extension: "webm" },
  { mimeType: "audio/mp4", extension: "mp4" },
  { mimeType: "audio/ogg;codecs=opus", extension: "ogg" },
];

/** First supported candidate, or a browser-default format whose extension is resolved after recording. */
export function pickRecordingFormat(isTypeSupported: (mimeType: string) => boolean): RecordingFormat {
  return CANDIDATES.find((c) => safeIsSupported(isTypeSupported, c.mimeType)) ?? { mimeType: "", extension: "webm" };
}

function safeIsSupported(isTypeSupported: (m: string) => boolean, mimeType: string): boolean {
  try {
    return isTypeSupported(mimeType);
  } catch {
    return false;
  }
}

/** Map the recorder's actual mime type (e.g. "audio/mp4; codecs=mp4a.40.2") to an upload extension. */
export function extensionForMimeType(mimeType: string): RecordingFormat["extension"] | null {
  const base = mimeType.split(";")[0]?.trim().toLowerCase() ?? "";
  switch (base) {
    case "audio/webm":
    case "video/webm":
      return "webm";
    case "audio/mp4":
    case "video/mp4":
    case "audio/x-m4a":
    case "audio/aac":
      return "mp4";
    case "audio/ogg":
      return "ogg";
    case "audio/wav":
    case "audio/x-wav":
      return "wav";
    default:
      return null;
  }
}
