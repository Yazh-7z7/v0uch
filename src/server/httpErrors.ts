import "server-only";
import { NextResponse } from "next/server";
import { EmptyTranscriptError, ProviderError, type ProviderErrorKind } from "@/application/errors";
import { ConfigError } from "./config";

/** Stable error body for every API route: { error: CODE, message: rep-safe text, retryable }. */
export function errorResponse(status: number, code: string, message: string, retryable: boolean) {
  return NextResponse.json({ error: code, message, retryable }, { status });
}

const PROVIDER_STATUS: Record<ProviderErrorKind, number> = {
  auth: 502,
  "rate-limited": 503,
  timeout: 504,
  unavailable: 502,
  "bad-response": 502,
  "bad-request": 502,
};

/** Map known application errors to responses. Unknown errors become a generic 500 (details only in server logs). */
export function toErrorResponse(error: unknown) {
  if (error instanceof EmptyTranscriptError) {
    return errorResponse(422, "EMPTY_TRANSCRIPT", "I couldn't hear any words in that. Please try again, a little closer to the phone.", true);
  }
  if (error instanceof ProviderError) {
    const retryable = error.kind !== "auth" && error.kind !== "bad-request";
    return errorResponse(PROVIDER_STATUS[error.kind], `PROVIDER_${error.kind.toUpperCase().replace("-", "_")}`, error.message, retryable);
  }
  if (error instanceof ConfigError) {
    console.error(error.message);
    return errorResponse(500, "CONFIG_INVALID", "The server isn't configured yet (missing API key).", false);
  }
  console.error("Unexpected error:", error instanceof Error ? error.message : error);
  return errorResponse(500, "INTERNAL", "Something went wrong on the server. Please try again.", true);
}
