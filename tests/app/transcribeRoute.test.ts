import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProviderError } from "@/application/errors";
import type { TranscriptionResult } from "@/application/ports";

vi.mock("server-only", () => ({}));

const transcribe = vi.fn<(audio: Blob, filename: string) => Promise<TranscriptionResult>>();
vi.mock("@/server/providers", () => ({ createSpeechToText: () => ({ transcribe }) }));

const env = process.env as Record<string, string | undefined>;
env.GROQ_API_KEY = "test-key";
const { POST } = await import("@/app/api/transcribe/route");

function upload(bytes: number, name = "debrief.webm") {
  const form = new FormData();
  form.append("audio", new File([new Uint8Array(bytes)], name));
  return new Request("http://localhost/api/transcribe", { method: "POST", body: form });
}

describe("POST /api/transcribe", () => {
  // Braces matter: a function returned from beforeEach is run by Vitest as a cleanup hook.
  beforeEach(() => {
    transcribe.mockReset();
  });

  it("returns the transcript and server latency", async () => {
    transcribe.mockResolvedValue({ text: "Customer said Friday works.", language: "english", latencyMs: 412, noSpeechProbability: 0.01 });
    const res = await POST(upload(5_000));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ text: "Customer said Friday works.", language: "english", sttMs: 412 });
    expect(transcribe.mock.calls[0]?.[1]).toBe("debrief.webm");
  });

  it("422 for an empty transcript (retryable)", async () => {
    transcribe.mockResolvedValue({ text: " ", latencyMs: 10 });
    const res = await POST(upload(5_000));
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ error: "EMPTY_TRANSCRIPT", retryable: true });
  });

  it("validation errors never reach the provider", async () => {
    expect((await POST(upload(10))).status).toBe(422);
    expect((await POST(upload(5_000, "a.txt"))).status).toBe(415);
    expect((await POST(new Request("http://localhost/api/transcribe", { method: "POST", body: "nope" }))).status).toBe(400);
    expect(transcribe).not.toHaveBeenCalled();
  });

  it("maps provider failures to clear, non-leaky errors", async () => {
    transcribe.mockRejectedValue(new ProviderError("rate-limited", "The service is busy (rate limit). Please try again in a moment."));
    let res = await POST(upload(5_000));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ error: "PROVIDER_RATE_LIMITED", retryable: true });

    transcribe.mockRejectedValue(new ProviderError("auth", "The server's Groq API key was rejected. Check GROQ_API_KEY."));
    res = await POST(upload(5_000));
    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({ error: "PROVIDER_AUTH", retryable: false });

  });

  it("hides unexpected internal errors from the client", async () => {
    transcribe.mockImplementation(async () => {
      throw new Error("secret internal detail");
    });
    const res = await POST(upload(5_000));
    const body = await res.json();
    expect(res.status).toBe(500);
    expect(JSON.stringify(body)).not.toContain("secret internal detail");
  });
});
