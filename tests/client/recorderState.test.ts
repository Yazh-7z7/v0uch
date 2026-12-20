import { describe, expect, it } from "vitest";
import { formatDuration, initialRecorderState, recorderReducer, statusLabel, type RecorderState } from "@/client/recorderState";

const recording = { durationMs: 4200, speechMs: 3000, extension: "webm", mimeType: "audio/webm", sizeBytes: 30_000, stoppedBy: "silence" as const };

function apply(state: RecorderState, ...actions: Parameters<typeof recorderReducer>[1][]) {
  return actions.reduce(recorderReducer, state);
}

describe("recorderReducer", () => {
  it("happy path: ready → starting → listening → stopping → recorded", () => {
    const s = apply(initialRecorderState, { type: "START_REQUESTED" }, { type: "STARTED", at: 1 }, { type: "STOP_REQUESTED" }, { type: "RECORDED", recording });
    expect(s).toEqual({ status: "recorded", recording });
  });

  it("auto-stop can deliver a recording straight from listening", () => {
    const s = apply(initialRecorderState, { type: "START_REQUESTED" }, { type: "STARTED", at: 1 }, { type: "RECORDED", recording });
    expect(s.status).toBe("recorded");
  });

  it("errors are recoverable: retry from error starts again", () => {
    const failed = apply(initialRecorderState, { type: "START_REQUESTED" }, { type: "FAILED", kind: "permission-denied" });
    expect(failed).toEqual({ status: "error", kind: "permission-denied" });
    expect(recorderReducer(failed, { type: "START_REQUESTED" }).status).toBe("starting");
    expect(recorderReducer(failed, { type: "RESET" }).status).toBe("ready");
  });

  it("ignores out-of-order actions", () => {
    expect(recorderReducer(initialRecorderState, { type: "STOP_REQUESTED" })).toBe(initialRecorderState);
    expect(recorderReducer(initialRecorderState, { type: "STARTED", at: 1 })).toBe(initialRecorderState);
    expect(recorderReducer(initialRecorderState, { type: "RECORDED", recording })).toBe(initialRecorderState);
    const listening = apply(initialRecorderState, { type: "START_REQUESTED" }, { type: "STARTED", at: 1 });
    expect(recorderReducer(listening, { type: "START_REQUESTED" })).toBe(listening); // no double start
  });

  it("status labels", () => {
    expect(statusLabel({ status: "ready" })).toBe("Ready");
    expect(statusLabel({ status: "listening", startedAt: 0 })).toBe("Listening");
    expect(statusLabel({ status: "stopping" })).toBe("Processing");
    expect(statusLabel({ status: "recorded", recording })).toBe("Your turn");
    expect(statusLabel({ status: "error", kind: "unknown" })).toBe("Needs attention");
  });
});

describe("formatDuration", () => {
  it.each([
    [0, "0:00"],
    [999, "0:00"],
    [4_200, "0:04"],
    [65_000, "1:05"],
    [-5, "0:00"],
  ])("%d ms → %s", (ms, text) => expect(formatDuration(ms)).toBe(text));
});
