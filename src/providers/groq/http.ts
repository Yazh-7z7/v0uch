/**
 * Minimal HTTP client for Groq's OpenAI-compatible API: timeout, bounded retries on 429/5xx/network
 * errors (honouring retry-after), and translation of failures into ProviderError.
 */
import { ProviderError } from "@/application/errors";

export interface GroqHttpOptions {
  apiKey: string;
  baseUrl: string;
  timeoutMs: number;
  maxRetries: number;
  /** Injected for tests. */
  fetchImpl?: typeof fetch;
  /** Injected for tests (avoid real waiting). */
  sleep?: (ms: number) => Promise<void>;
}

const MAX_BACKOFF_MS = 8_000;
const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function parseRetryAfterMs(header: string | null): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.round(seconds * 1000);
  const date = Date.parse(header);
  return Number.isNaN(date) ? undefined : Math.max(0, date - Date.now());
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

/** POST to `${baseUrl}${path}` and return parsed JSON, or throw ProviderError. */
export async function groqPostJson(
  options: GroqHttpOptions,
  path: string,
  body: FormData | Record<string, unknown>,
): Promise<unknown> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const sleep = options.sleep ?? defaultSleep;
  const isForm = body instanceof FormData;
  let lastError: ProviderError | undefined;

  for (let attempt = 0; attempt <= options.maxRetries; attempt++) {
    if (attempt > 0) {
      const backoff = lastError?.retryAfterMs ?? 500 * 2 ** (attempt - 1);
      await sleep(Math.min(backoff, MAX_BACKOFF_MS));
    }

    let response: Response;
    try {
      response = await fetchImpl(`${options.baseUrl.replace(/\/$/, "")}${path}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${options.apiKey}`,
          ...(isForm ? {} : { "Content-Type": "application/json" }),
        },
        body: isForm ? body : JSON.stringify(body),
        signal: AbortSignal.timeout(options.timeoutMs),
      });
    } catch (error) {
      const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
      lastError = timedOut
        ? new ProviderError("timeout", `The AI service didn't answer within ${Math.round(options.timeoutMs / 1000)} s.`)
        : new ProviderError("unavailable", "The server couldn't reach the AI service. Please try again.");
      continue;
    }

    if (response.ok) {
      const text = await response.text();
      try {
        return JSON.parse(text) as unknown;
      } catch {
        throw new ProviderError("bad-response", "The service returned an unreadable response.");
      }
    }

    const { message: detail, code } = await safeErrorDetail(response);
    if (response.status === 401 || response.status === 403) {
      throw new ProviderError("auth", "The server's Groq API key was rejected. Check GROQ_API_KEY.");
    }
    // Groq returns 400 json_validate_failed when constrained output still fails validation: worth one more try.
    if (response.status === 400 && code === "json_validate_failed") {
      lastError = new ProviderError("bad-response", "The model returned output that didn't match the schema.");
      continue;
    }
    if (!isRetryableStatus(response.status)) {
      throw new ProviderError("bad-request", `The service rejected the request (${response.status})${detail ? `: ${detail}` : ""}.`);
    }
    lastError =
      response.status === 429
        ? new ProviderError("rate-limited", "The service is busy (rate limit). Please try again in a moment.", parseRetryAfterMs(response.headers.get("retry-after")))
        : new ProviderError("unavailable", `The service had a temporary problem (${response.status}). Please try again.`);
  }

  throw lastError ?? new ProviderError("unavailable", "The service is unavailable.");
}

async function safeErrorDetail(response: Response): Promise<{ message: string; code: string }> {
  try {
    const json = (await response.json()) as { error?: { message?: unknown; code?: unknown } };
    const message = json.error?.message;
    const code = json.error?.code;
    return { message: typeof message === "string" ? message.slice(0, 200) : "", code: typeof code === "string" ? code : "" };
  } catch {
    return { message: "", code: "" };
  }
}
