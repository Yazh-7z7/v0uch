/**
 * Typed failures the application layer understands. Providers translate vendor errors into these,
 * and the API layer maps them to HTTP responses. Each has a message safe to show the rep.
 */

export type ProviderErrorKind = "auth" | "rate-limited" | "timeout" | "unavailable" | "bad-response" | "bad-request";

export class ProviderError extends Error {
  constructor(
    public readonly kind: ProviderErrorKind,
    message: string,
    public readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

/** The audio was fine to upload, but contained no usable speech. */
export class EmptyTranscriptError extends Error {
  constructor(public readonly reason: "blank" | "no-speech") {
    super(reason === "blank" ? "The transcription came back empty." : "No speech was detected in the recording.");
    this.name = "EmptyTranscriptError";
  }
}
