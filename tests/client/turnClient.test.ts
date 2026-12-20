import { describe, expect, it, vi } from "vitest";
import { requestNextTurn } from "@/client/turnClient";
import { newSession } from "../helpers/fixtures";

describe("requestNextTurn", () => {
  it("posts session + answer as JSON and returns the reply", async () => {
    const agentTurn = { role: "agent", kind: "question", text: "Who else decides?", targetField: "decisionMakers" };
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ session: newSession(), agentTurn, llmMs: 500, fallback: null }), { status: 200 }));
    const result = await requestNextTurn(newSession(), "It went well", { endOfSpeech: "typed" }, fetchImpl as unknown as typeof fetch);
    expect(result).toMatchObject({ ok: true, agentTurn, llmMs: 500 });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/turn");
    expect(JSON.parse(init.body as string)).toMatchObject({ repText: "It went well", repLatency: { endOfSpeech: "typed" } });
  });

  it("returns the server's error (e.g. session already final)", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ error: "SESSION_FINAL", message: "done", retryable: false }), { status: 409 }));
    expect(await requestNextTurn(newSession(), "x", undefined, fetchImpl as unknown as typeof fetch)).toEqual({
      ok: false,
      code: "SESSION_FINAL",
      message: "done",
      retryable: false,
    });
  });
});
