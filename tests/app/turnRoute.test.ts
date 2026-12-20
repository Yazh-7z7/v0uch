import { beforeEach, describe, expect, it, vi } from "vitest";
import { SessionFinalizedError } from "@/application/debrief/DebriefService";
import { ProviderError } from "@/application/errors";
import { newSession } from "../helpers/fixtures";

vi.mock("server-only", () => ({}));
const nextTurn = vi.fn();
vi.mock("@/server/providers", () => ({ createDebriefService: () => ({ nextTurn }) }));

(process.env as Record<string, string | undefined>).GROQ_API_KEY = "test-key";
const { POST } = await import("@/app/api/turn/route");

const post = (body: unknown) =>
  new Request("http://localhost/api/turn", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });

describe("POST /api/turn", () => {
  beforeEach(() => {
    nextTurn.mockReset();
  });

  it("returns the next agent turn and the updated session", async () => {
    const session = newSession();
    const agentTurn = { role: "agent", kind: "question", text: "What did she say exactly?", targetField: "interest" };
    nextTurn.mockResolvedValue({ session, agentTurn, llmMs: 321, fallback: null });
    const res = await POST(post({ session, repText: "  It went well.  " }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ agentTurn, llmMs: 321, fallback: null });
    expect(nextTurn.mock.calls[0]?.[1]).toBe("It went well.");
  });

  it("400 for invalid JSON, an empty answer, or a malformed session", async () => {
    expect((await POST(post("{nope"))).status).toBe(400);
    expect((await POST(post({ session: newSession(), repText: "   " }))).status).toBe(400);
    expect((await POST(post({ session: { turns: [] }, repText: "x" }))).status).toBe(400);
    expect(nextTurn).not.toHaveBeenCalled();
  });

  it("413 for an oversized body", async () => {
    expect((await POST(post({ session: newSession(), repText: "x".repeat(250_000) }))).status).toBe(413);
  });

  it("409 when the session is already final", async () => {
    nextTurn.mockRejectedValue(new SessionFinalizedError());
    const res = await POST(post({ session: newSession(), repText: "one more" }));
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ error: "SESSION_FINAL", retryable: false });
  });

  it("maps provider failures to retryable errors", async () => {
    nextTurn.mockRejectedValue(new ProviderError("rate-limited", "busy"));
    const res = await POST(post({ session: newSession(), repText: "hello" }));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ retryable: true });
  });
});
