import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { ConfigError, parseServerConfig } = await import("@/server/config");

describe("parseServerConfig", () => {
  it("applies documented defaults when only the key is set", () => {
    const config = parseServerConfig({ GROQ_API_KEY: "test-key" });
    expect(config).toMatchObject({
      GROQ_BASE_URL: "https://api.groq.com/openai/v1",
      STT_MODEL: "whisper-large-v3",
      LLM_MODEL: "openai/gpt-oss-20b",
      LLM_REASONING_EFFORT: "low",
      MAX_FOLLOW_UP_QUESTIONS: 5,
    });
    expect(config.STT_LANGUAGE).toBeUndefined();
  });

  it("fails with a readable message when GROQ_API_KEY is missing", () => {
    expect(() => parseServerConfig({})).toThrow(ConfigError);
    expect(() => parseServerConfig({})).toThrow(/GROQ_API_KEY is missing/);
    expect(() => parseServerConfig({ GROQ_API_KEY: "   " })).toThrow(/GROQ_API_KEY is missing/);
  });

  it("treats empty strings as unset (so .env.example blanks fall back to defaults)", () => {
    const config = parseServerConfig({ GROQ_API_KEY: "k", STT_MODEL: "", STT_LANGUAGE: "" });
    expect(config.STT_MODEL).toBe("whisper-large-v3");
    expect(config.STT_LANGUAGE).toBeUndefined();
  });

  it("never allows more than 5 follow-up questions (spec hard rule)", () => {
    expect(() => parseServerConfig({ GROQ_API_KEY: "k", MAX_FOLLOW_UP_QUESTIONS: "6" })).toThrow(ConfigError);
    expect(parseServerConfig({ GROQ_API_KEY: "k", MAX_FOLLOW_UP_QUESTIONS: "3" }).MAX_FOLLOW_UP_QUESTIONS).toBe(3);
  });

  it("rejects invalid enum and URL values", () => {
    expect(() => parseServerConfig({ GROQ_API_KEY: "k", LLM_REASONING_EFFORT: "max" })).toThrow(ConfigError);
    expect(() => parseServerConfig({ GROQ_API_KEY: "k", GROQ_BASE_URL: "not a url" })).toThrow(ConfigError);
  });
});
