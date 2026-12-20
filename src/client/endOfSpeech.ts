/**
 * End-of-speech detection (ADR-002). Pure logic, no browser APIs, so it is fully unit-testable.
 *
 * Input: a stream of loudness frames ({ atMs, rms }) sampled every ~50 ms from the microphone.
 * Output, per frame: keep listening, or stop (silence after enough speech, or max duration).
 *
 * The speech threshold adapts to background noise: a slow-moving noise floor is tracked on quiet
 * frames, and a frame counts as speech only when it is clearly louder than that floor.
 */

export type DebriefPhase = "opening" | "answer";

export interface EndOfSpeechConfig {
  /** Voiced time required before a pause may end the recording. Protects the opening story. */
  minSpeechMs: number;
  /** Continuous silence (after minSpeechMs of speech) that ends the recording. */
  silenceMs: number;
  /** Hard cap on recording length. */
  maxDurationMs: number;
  /** Absolute RMS floor below which nothing counts as speech (0..1 scale). */
  minSpeechRms: number;
  /** A frame is speech when rms > noiseFloor * speechToNoiseRatio (and > minSpeechRms). */
  speechToNoiseRatio: number;
}

/** Defaults per phase. Tunable after real-phone tests (logged per turn). */
export const END_OF_SPEECH_DEFAULTS: Record<DebriefPhase, EndOfSpeechConfig> = {
  opening: { minSpeechMs: 5_000, silenceMs: 2_500, maxDurationMs: 120_000, minSpeechRms: 0.015, speechToNoiseRatio: 2.5 },
  answer: { minSpeechMs: 800, silenceMs: 1_500, maxDurationMs: 120_000, minSpeechRms: 0.015, speechToNoiseRatio: 2.5 },
};

export interface LevelFrame {
  /** Milliseconds since recording started. Must be non-decreasing. */
  atMs: number;
  /** Root-mean-square amplitude, 0..1. */
  rms: number;
}

export type EndOfSpeechDecision =
  | { type: "continue"; isSpeech: boolean }
  | { type: "stop"; reason: "silence" | "max-duration" };

export interface EndOfSpeechDetector {
  push(frame: LevelFrame): EndOfSpeechDecision;
  /** Total voiced time so far (ms). */
  readonly speechMs: number;
  /** True once any speech has been heard. */
  readonly heardSpeech: boolean;
}

const NOISE_FLOOR_SMOOTHING = 0.05;

export function createEndOfSpeechDetector(config: EndOfSpeechConfig): EndOfSpeechDetector {
  let noiseFloor: number | null = null;
  let lastAtMs: number | null = null;
  let lastSpeechAtMs: number | null = null;
  let speechMs = 0;

  return {
    get speechMs() {
      return speechMs;
    },
    get heardSpeech() {
      return lastSpeechAtMs !== null;
    },
    push({ atMs, rms }) {
      const elapsedSinceLast = lastAtMs === null ? 0 : Math.max(0, atMs - lastAtMs);
      lastAtMs = atMs;

      if (atMs >= config.maxDurationMs) return { type: "stop", reason: "max-duration" };

      noiseFloor ??= Math.min(rms, config.minSpeechRms);
      const threshold = Math.max(config.minSpeechRms, noiseFloor * config.speechToNoiseRatio);
      const isSpeech = rms > threshold;

      if (isSpeech) {
        speechMs += elapsedSinceLast;
        lastSpeechAtMs = atMs;
      } else {
        // Only quiet frames move the noise floor, so speech never raises the threshold.
        noiseFloor = noiseFloor * (1 - NOISE_FLOOR_SMOOTHING) + rms * NOISE_FLOOR_SMOOTHING;
      }

      const silentFor = lastSpeechAtMs === null ? 0 : atMs - lastSpeechAtMs;
      if (speechMs >= config.minSpeechMs && silentFor >= config.silenceMs) {
        return { type: "stop", reason: "silence" };
      }
      return { type: "continue", isSpeech };
    },
  };
}

/** RMS of a block of float PCM samples (-1..1). */
export function rmsOf(samples: ArrayLike<number>): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i] ?? 0;
    sum += s * s;
  }
  return Math.sqrt(sum / samples.length);
}
