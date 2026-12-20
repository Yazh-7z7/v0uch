import { describe, expect, it } from "vitest";
import { RECORDER_ERROR_MESSAGES, RecorderError, classifyMediaError } from "@/client/recorderErrors";

describe("classifyMediaError", () => {
  it.each([
    ["NotAllowedError", "permission-denied"],
    ["SecurityError", "permission-denied"],
    ["NotFoundError", "no-microphone"],
    ["OverconstrainedError", "no-microphone"],
    ["NotReadableError", "mic-busy"],
    ["NotSupportedError", "unsupported"],
    ["SomethingElse", "unknown"],
  ])("DOMException %s → %s", (name, kind) => {
    expect(classifyMediaError({ name })).toBe(kind);
  });

  it("passes RecorderError kinds through and handles non-objects", () => {
    expect(classifyMediaError(new RecorderError("too-short"))).toBe("too-short");
    expect(classifyMediaError("nope")).toBe("unknown");
    expect(classifyMediaError(null)).toBe("unknown");
  });

  it("has a plain-language message for every kind", () => {
    for (const message of Object.values(RECORDER_ERROR_MESSAGES)) {
      expect(message.title.length).toBeGreaterThan(5);
      expect(message.help.length).toBeGreaterThan(10);
    }
  });
});
