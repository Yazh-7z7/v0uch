import { describe, expect, it, vi } from "vitest";
import { ProviderError } from "@/application/errors";
import { GroqWhisperSTT } from "@/providers/groq/GroqWhisperSTT";
import { parseRetryAfterMs } from "@/providers/groq/http";

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

function makeStt(responses: Array<Response | Error>, overrides: Partial<ConstructorParameters<typeof GroqWhisperSTT>[0]> = {}) {
  const queue = [...responses];
  const fetchImpl = vi.fn(async () => {
    const next = queue.shift();
    if (!next) throw new Error("no more mocked responses");
    if (next instanceof Error) throw next;
    return next;
  });
  const sleep = vi.fn(async () => undefined);
  const stt = new GroqWhisperSTT({
    apiKey: "test-key",
    baseUrl: "https://api.groq.test/openai/v1/",
    model: "whisper-large-v3",
    timeoutMs: 5_000,
    maxRetries: 1,
    fetchImpl: fetchImpl as unknown as typeof fetch,
    sleep,
    ...overrides,
  });
  return { stt, fetchImpl, sleep };
}

const audio = new Blob([new Uint8Array(2048)], { type: "audio/webm" });

describe("GroqWhisperSTT", () => {
  it("sends the right request and returns trimmed text, language and no-speech probability", async () => {
    const { stt, fetchImpl } = makeStt([
      json({ text: "  Unhone bola premium thoda zyada hai.  ", language: "hindi", segments: [{ no_speech_prob: 0.02 }, { no_speech_prob: 0.4 }] }),
    ]);
    const result = await stt.transcribe(audio, "debrief.webm");

    expect(result).toMatchObject({ text: "Unhone bola premium thoda zyada hai.", language: "hindi", noSpeechProbability: 0.02 });
    expect(result.latencyMs).toBeGreaterThanOrEqual(0);

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.groq.test/openai/v1/audio/transcriptions");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-key");
    const form = init.body as FormData;
    expect(form.get("model")).toBe("whisper-large-v3");
    expect(form.get("response_format")).toBe("verbose_json");
    expect(form.get("language")).toBeNull(); // auto-detect for Hinglish
    expect((form.get("file") as File).name).toBe("debrief.webm");
  });

  it("passes a language hint only when configured", async () => {
    const { stt, fetchImpl } = makeStt([json({ text: "ok" })], { language: "hi" });
    await stt.transcribe(audio, "debrief.webm");
    const form = (fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body as FormData;
    expect(form.get("language")).toBe("hi");
  });

  it("retries once on 429, honouring retry-after, then succeeds", async () => {
    const { stt, fetchImpl, sleep } = makeStt([json({ error: { message: "rate" } }, 429, { "retry-after": "2" }), json({ text: "hello" })]);
    await expect(stt.transcribe(audio, "debrief.webm")).resolves.toMatchObject({ text: "hello" });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(2_000);
  });

  it("gives up after retries on repeated 5xx with an 'unavailable' error", async () => {
    const { stt, fetchImpl } = makeStt([json({}, 503), json({}, 500)]);
    await expect(stt.transcribe(audio, "debrief.webm")).rejects.toMatchObject({ kind: "unavailable" });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("does not retry a rejected API key", async () => {
    const { stt, fetchImpl } = makeStt([json({ error: { message: "Invalid API Key" } }, 401)]);
    await expect(stt.transcribe(audio, "debrief.webm")).rejects.toMatchObject({ kind: "auth" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("does not retry a 400 and includes the provider's reason", async () => {
    const { stt } = makeStt([json({ error: { message: "file must be one of flac, mp3, ..." } }, 400)]);
    await expect(stt.transcribe(audio, "debrief.webm")).rejects.toThrow(/file must be one of/);
  });

  it("maps timeouts and network failures, retrying them", async () => {
    const timeout = Object.assign(new Error("timed out"), { name: "TimeoutError" });
    const { stt } = makeStt([timeout, timeout]);
    await expect(stt.transcribe(audio, "debrief.webm")).rejects.toMatchObject({ kind: "timeout" });

    const { stt: stt2 } = makeStt([new TypeError("fetch failed"), json({ text: "recovered" })]);
    await expect(stt2.transcribe(audio, "debrief.webm")).resolves.toMatchObject({ text: "recovered" });
  });

  it("rejects non-JSON and schema-violating responses as bad-response", async () => {
    const { stt } = makeStt([new Response("<html>oops</html>", { status: 200 })]);
    await expect(stt.transcribe(audio, "debrief.webm")).rejects.toMatchObject({ kind: "bad-response" });

    const { stt: stt2 } = makeStt([json({ transcript: "wrong field" })]);
    await expect(stt2.transcribe(audio, "debrief.webm")).rejects.toBeInstanceOf(ProviderError);
  });
});

describe("parseRetryAfterMs", () => {
  it("parses seconds and ignores junk", () => {
    expect(parseRetryAfterMs("1.5")).toBe(1_500);
    expect(parseRetryAfterMs(null)).toBeUndefined();
    expect(parseRetryAfterMs("soon")).toBeUndefined();
  });
});

describe("rate limits (live finding 2026-12-20: free tier 8K tokens/min)", () => {
  it("waits out a short retry-after (up to 20 s) instead of the 8 s backoff cap", async () => {
    const { stt, sleep } = makeStt([json({ error: { message: "Rate limit reached ... tokens per minute" } }, 429, { "retry-after": "14" }), json({ text: "ok" })]);
    await stt.transcribe(audio, "debrief.webm");
    expect(sleep).toHaveBeenCalledWith(14_000);
  });

  it("fails fast with a clear message when the wait is long (daily quota)", async () => {
    const { stt, fetchImpl, sleep } = makeStt([json({ error: { message: "Rate limit reached ... tokens per day" } }, 429, { "retry-after": "1800" })]);
    await expect(stt.transcribe(audio, "debrief.webm")).rejects.toMatchObject({ kind: "rate-limited", message: expect.stringMatching(/about 30 min/) });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });
});
