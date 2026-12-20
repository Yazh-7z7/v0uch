import { describe, expect, it, vi } from "vitest";
import { uploadForTranscription } from "@/client/transcribeClient";

const blob = new Blob([new Uint8Array(2000)], { type: "audio/mp4" });
const respond = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe("uploadForTranscription", () => {
  it("uploads as debrief.<ext> and returns transcript with both latencies", async () => {
    const fetchImpl = respond({ text: "hi", language: "english", sttMs: 300 });
    const result = await uploadForTranscription(blob, "mp4", fetchImpl);
    expect(result).toMatchObject({ ok: true, text: "hi", sttMs: 300 });
    if (result.ok) expect(result.uploadAndSttMs).toBeGreaterThanOrEqual(0);
    const form = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0]?.[1]?.body as FormData;
    expect((form.get("audio") as File).name).toBe("debrief.mp4");
  });

  it("passes through server error messages", async () => {
    const result = await uploadForTranscription(blob, "webm", respond({ error: "EMPTY_TRANSCRIPT", message: "I couldn't hear any words", retryable: true }, 422));
    expect(result).toEqual({ ok: false, code: "EMPTY_TRANSCRIPT", message: "I couldn't hear any words", retryable: true });
  });

  it("handles network failure and unreadable replies", async () => {
    const offline = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    }) as unknown as typeof fetch;
    expect(await uploadForTranscription(blob, "webm", offline)).toMatchObject({ ok: false, code: "NETWORK", retryable: true });

    const html = vi.fn(async () => new Response("<html>", { status: 502 })) as unknown as typeof fetch;
    expect(await uploadForTranscription(blob, "webm", html)).toMatchObject({ ok: false, code: "BAD_RESPONSE" });
  });
});

describe("network error wording (T1.3 user report)", () => {
  it("says the v0uch server couldn't be reached, not 'check your signal'", async () => {
    const offline = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    }) as unknown as typeof fetch;
    const result = await uploadForTranscription(blob, "webm", offline);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/Couldn't reach the v0uch server/);
  });
});
