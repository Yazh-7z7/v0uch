/** Recoverable recorder failures, each with a plain-language explanation for the rep. */

export type RecorderErrorKind =
  | "insecure-context"
  | "unsupported"
  | "permission-denied"
  | "no-microphone"
  | "mic-busy"
  | "too-short"
  | "no-speech"
  | "unknown";

export class RecorderError extends Error {
  constructor(
    public readonly kind: RecorderErrorKind,
    detail?: string,
  ) {
    super(detail ?? kind);
    this.name = "RecorderError";
  }
}

export const RECORDER_ERROR_MESSAGES: Record<RecorderErrorKind, { title: string; help: string }> = {
  "insecure-context": {
    title: "The microphone needs a secure link",
    help: "Open v0uch over https:// (or on localhost). Phones block the microphone on plain http.",
  },
  unsupported: {
    title: "This browser can't record audio",
    help: "Use Chrome on Android or Safari on iPhone (iOS 14.3+). You can type your debrief instead.",
  },
  "permission-denied": {
    title: "Microphone access is blocked",
    help: "Allow the microphone for this site in your browser settings (tap the lock icon by the address), then try again.",
  },
  "no-microphone": {
    title: "No microphone found",
    help: "Check that your phone's microphone works, or connect a headset, then try again.",
  },
  "mic-busy": {
    title: "The microphone is in use",
    help: "Another app (a call or voice recorder) may be using it. Close it and try again.",
  },
  "too-short": {
    title: "That was too short",
    help: "Hold on a moment longer and speak, then tap Done.",
  },
  "no-speech": {
    title: "I didn't hear anything",
    help: "Check the microphone isn't covered and speak a little closer to the phone.",
  },
  unknown: {
    title: "Recording failed",
    help: "Please try again. If it keeps failing, you can type your debrief instead.",
  },
};

/** Map a getUserMedia / MediaRecorder exception to a recoverable kind. */
export function classifyMediaError(error: unknown): RecorderErrorKind {
  if (error instanceof RecorderError) return error.kind;
  const name = typeof error === "object" && error !== null && "name" in error ? String(error.name) : "";
  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return "permission-denied";
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "OverconstrainedError":
      return "no-microphone";
    case "NotSupportedError":
      return "unsupported";
    case "NotReadableError":
    case "TrackStartError":
    case "AbortError":
      return "mic-busy";
    default:
      return "unknown";
  }
}
