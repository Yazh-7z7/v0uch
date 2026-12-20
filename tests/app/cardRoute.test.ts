import { beforeEach, describe, expect, it, vi } from "vitest";
import { SessionNotFinishedError } from "@/application/card/CardBuilder";
import { emptyCard } from "@/domain/visitCard";
import { newSession } from "../helpers/fixtures";

vi.mock("server-only", () => ({}));
const build = vi.fn();
vi.mock("@/server/providers", () => ({ createCardBuilder: () => ({ build }) }));
(process.env as Record<string, string | undefined>).GROQ_API_KEY = "test-key";
const { POST } = await import("@/app/api/card/route");

const post = (body: unknown) => new Request("http://localhost/api/card", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });

describe("POST /api/card", () => {
  beforeEach(() => {
    build.mockReset();
  });

  it("returns the built card", async () => {
    const built = { card: emptyCard(), flags: {}, followUp: { text: "Hi", language: "en", source: "model", editedByRep: false }, cardSource: "builder", followUpProblems: [], llmMs: 900 };
    build.mockResolvedValue(built);
    const res = await POST(post({ session: newSession({ phase: "final" }) }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ...built,
      meta: { sttModel: "whisper-large-v3", llmModel: "openai/gpt-oss-20b", promptVersions: { interviewer: "interviewer.v2", cardBuilder: "cardBuilder.v2" } },
    });
  });

  it("400 for bad input, 409 for an unfinished debrief", async () => {
    expect((await POST(post("{"))).status).toBe(400);
    expect((await POST(post({ session: {} }))).status).toBe(400);
    build.mockRejectedValue(new SessionNotFinishedError());
    const res = await POST(post({ session: newSession() }));
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ error: "SESSION_NOT_FINAL" });
  });
});
