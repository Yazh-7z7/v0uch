import { describe, expect, it } from "vitest";
import { END_OF_SPEECH_DEFAULTS, createEndOfSpeechDetector, rmsOf, type EndOfSpeechConfig } from "@/client/endOfSpeech";

const FRAME = 50;
const SPEECH = 0.12;
const QUIET = 0.004;

/** Build a frame sequence from segments of [durationMs, rms]. */
function frames(segments: Array<[number, number]>) {
  const out: Array<{ atMs: number; rms: number }> = [];
  let t = 0;
  for (const [duration, rms] of segments) {
    for (let elapsed = 0; elapsed < duration; elapsed += FRAME) {
      out.push({ atMs: t, rms });
      t += FRAME;
    }
  }
  return out;
}

/** Feed frames; return the time and reason of the first stop, or null. */
function run(config: EndOfSpeechConfig, segments: Array<[number, number]>) {
  const detector = createEndOfSpeechDetector(config);
  for (const frame of frames(segments)) {
    const decision = detector.push(frame);
    if (decision.type === "stop") return { atMs: frame.atMs, reason: decision.reason };
  }
  return null;
}

const opening = END_OF_SPEECH_DEFAULTS.opening;
const answer = END_OF_SPEECH_DEFAULTS.answer;

describe("end-of-speech: opening story (spec: don't interrupt the rep mid-story)", () => {
  it("never stops during a long story with natural pauses shorter than the silence window", () => {
    const story: Array<[number, number]> = [[500, QUIET]];
    for (let i = 0; i < 12; i++) story.push([4_000, SPEECH], [2_000, QUIET]); // 2 s pauses, ~72 s total
    expect(run(opening, story)).toBeNull();
  });

  it("stops ~2.5 s after the rep finishes, once 5 s of speech has been heard", () => {
    const result = run(opening, [[500, QUIET], [8_000, SPEECH], [5_000, QUIET]]);
    expect(result?.reason).toBe("silence");
    // speech ends at 8,500 ms; the stop lands 2.5 s later (±1 frame)
    expect(result!.atMs).toBeGreaterThanOrEqual(8_500 + 2_500 - FRAME);
    expect(result!.atMs).toBeLessThanOrEqual(8_500 + 2_500 + FRAME);
  });

  it("does not stop on a long silence before the rep has said 5 s worth (e.g. a hesitant start)", () => {
    expect(run(opening, [[3_000, SPEECH], [10_000, QUIET]])).toBeNull();
  });

  it("does not stop at all if the rep hasn't spoken yet (waits, doesn't cut off)", () => {
    expect(run(opening, [[20_000, QUIET]])).toBeNull();
  });

  it("stops at the maximum duration even while still talking", () => {
    const result = run({ ...opening, maxDurationMs: 10_000 }, [[15_000, SPEECH]]);
    expect(result).toEqual({ atMs: 10_000, reason: "max-duration" });
  });
});

describe("end-of-speech: answers", () => {
  it("stops after 1.5 s of silence following a short answer", () => {
    const result = run(answer, [[300, QUIET], [2_000, SPEECH], [3_000, QUIET]]);
    expect(result?.reason).toBe("silence");
    expect(result!.atMs).toBeGreaterThanOrEqual(2_300 + 1_500 - FRAME);
    expect(result!.atMs).toBeLessThanOrEqual(2_300 + 1_500 + FRAME);
  });

  it("does not treat a cough-length blip as a finished answer", () => {
    expect(run(answer, [[200, SPEECH], [5_000, QUIET]])).toBeNull();
  });
});

describe("end-of-speech: noise adaptation", () => {
  it("steady background noise (traffic hum) is not counted as speech", () => {
    const detector = createEndOfSpeechDetector(opening);
    const results = frames([[10_000, 0.03]]).map((f) => detector.push(f));
    // after the floor adapts, the hum is not speech
    const tail = results.slice(-50);
    expect(tail.every((r) => r.type === "continue" && !r.isSpeech)).toBe(true);
  });

  it("speech still registers clearly above that background noise", () => {
    const result = run(opening, [[3_000, 0.03], [7_000, 0.2], [4_000, 0.03]]);
    expect(result?.reason).toBe("silence");
  });

  it("tracks voiced time", () => {
    const detector = createEndOfSpeechDetector(opening);
    for (const f of frames([[1_000, QUIET], [2_000, SPEECH]])) detector.push(f);
    expect(detector.heardSpeech).toBe(true);
    expect(detector.speechMs).toBeGreaterThanOrEqual(1_900);
    expect(detector.speechMs).toBeLessThanOrEqual(2_000);
  });
});

describe("rmsOf", () => {
  it("computes root-mean-square", () => {
    expect(rmsOf([])).toBe(0);
    expect(rmsOf([0.5, -0.5, 0.5, -0.5])).toBeCloseTo(0.5);
    expect(rmsOf(new Float32Array([0, 0, 0]))).toBe(0);
  });
});
