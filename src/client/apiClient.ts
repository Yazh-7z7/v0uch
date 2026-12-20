/** Shared browser → v0uch API call: one place for network, unreadable-reply and HTTP error handling. */

export interface ApiFailure {
  ok: false;
  code: string;
  message: string;
  retryable: boolean;
}

export type ApiResult<T> = ({ ok: true; roundTripMs: number } & T) | ApiFailure;

/** Shown when fetch itself throws: no reply at all from the v0uch server. */
export const NETWORK_MESSAGE =
  "Couldn't reach the v0uch server. Check your internet connection (on a laptop: is `npm run dev` still running?) and try again.";

export async function callApi<T extends object>(
  path: string,
  init: RequestInit,
  fallbackMessage: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ApiResult<T>> {
  const started = performance.now();
  let response: Response;
  try {
    response = await fetchImpl(path, init);
  } catch {
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE, retryable: true };
  }
  const roundTripMs = Math.round(performance.now() - started);

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return {
      ok: false,
      code: "BAD_RESPONSE",
      message: `The server sent an unreadable reply (HTTP ${response.status}). Please try again.`,
      retryable: true,
    };
  }

  if (!response.ok) {
    const b = (body ?? {}) as { error?: unknown; message?: unknown; retryable?: unknown };
    return {
      ok: false,
      code: typeof b.error === "string" ? b.error : `HTTP_${response.status}`,
      message: typeof b.message === "string" ? b.message : fallbackMessage,
      retryable: typeof b.retryable === "boolean" ? b.retryable : true,
    };
  }
  return { ok: true, roundTripMs, ...(body as T) };
}
