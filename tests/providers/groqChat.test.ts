import { describe, expect, it, vi } from "vitest";
import { ProviderError } from "@/application/errors";
import { GroqChatLLM } from "@/providers/groq/GroqChatLLM";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const completion = (content: string | null, finish = "stop") => json({ model: "openai/gpt-oss-20b", choices: [{ message: { content }, finish_reason: finish }] });

function makeLlm(responses: Array<Response | Error>) {
  const queue = [...responses];
  const fetchImpl = vi.fn(async () => {
    const next = queue.shift();
    if (!next) throw new Error("no more mocked responses");
    if (next instanceof Error) throw next;
    return next;
  });
  const llm = new GroqChatLLM({
    apiKey: "test-key",
    baseUrl: "https://api.groq.test/openai/v1",
    model: "openai/gpt-oss-20b",
    temperature: 0.2,
    reasoningEffort: "low",
    maxCompletionTokens: 4096,
    strictSchema: true,
    timeoutMs: 5_000,
    maxRetries: 1,
    fetchImpl: fetchImpl as unknown as typeof fetch,
    sleep: async () => undefined,
  });
  return { llm, fetchImpl };
}

const request = { messages: [{ role: "system" as const, content: "sys" }, { role: "user" as const, content: "hi" }], jsonSchema: { name: "x", schema: { type: "object" } } };

describe("GroqChatLLM", () => {
  it("sends a strict json_schema request and parses the JSON content", async () => {
    const { llm, fetchImpl } = makeLlm([completion('{"ok":true}')]);
    const result = await llm.completeStructured(request);
    expect(result.data).toEqual({ ok: true });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.groq.test/openai/v1/chat/completions");
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({
      model: "openai/gpt-oss-20b",
      reasoning_effort: "low",
      max_completion_tokens: 4096,
      response_format: { type: "json_schema", json_schema: { name: "x", strict: true, schema: { type: "object" } } },
    });
  });

  it("retries Groq's json_validate_failed 400 as a bad response", async () => {
    const { llm, fetchImpl } = makeLlm([json({ error: { message: "Failed to validate JSON", code: "json_validate_failed" } }, 400), completion('{"ok":1}')]);
    expect((await llm.completeStructured(request)).data).toEqual({ ok: 1 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("does not retry an ordinary 400", async () => {
    const { llm, fetchImpl } = makeLlm([json({ error: { message: "bad model" } }, 400)]);
    await expect(llm.completeStructured(request)).rejects.toMatchObject({ kind: "bad-request" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["truncated output", completion('{"ok":', "length")],
    ["empty content", completion(null)],
    ["invalid JSON", completion("Sure! here is json")],
  ])("%s → bad-response", async (_name, response) => {
    const { llm } = makeLlm([response]);
    const err = await llm.completeStructured(request).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ProviderError);
    expect(err).toMatchObject({ kind: "bad-response" });
  });

  it("maps 401 to auth", async () => {
    const { llm } = makeLlm([json({ error: { message: "Invalid API Key" } }, 401)]);
    await expect(llm.completeStructured(request)).rejects.toMatchObject({ kind: "auth" });
  });
});
