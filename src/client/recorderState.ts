/**
 * Recorder UI state (pure reducer). The full interview state machine arrives in T1.4.
 * This covers one recording turn: ready → starting → listening → recorded | error.
 */
import type { RecorderErrorKind } from "./recorderErrors";
import type { StopReason } from "./recorder";

export interface RecordedSummary {
  durationMs: number;
  speechMs: number;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  stoppedBy: StopReason;
}

export type RecorderState =
  | { status: "ready" }
  | { status: "starting" }
  | { status: "listening"; startedAt: number }
  | { status: "stopping" }
  | { status: "recorded"; recording: RecordedSummary }
  | { status: "error"; kind: RecorderErrorKind };

export type RecorderAction =
  | { type: "START_REQUESTED" }
  | { type: "STARTED"; at: number }
  | { type: "STOP_REQUESTED" }
  | { type: "RECORDED"; recording: RecordedSummary }
  | { type: "FAILED"; kind: RecorderErrorKind }
  | { type: "RESET" };

export const initialRecorderState: RecorderState = { status: "ready" };

export function recorderReducer(state: RecorderState, action: RecorderAction): RecorderState {
  switch (action.type) {
    case "START_REQUESTED":
      return state.status === "ready" || state.status === "recorded" || state.status === "error"
        ? { status: "starting" }
        : state;
    case "STARTED":
      return state.status === "starting" ? { status: "listening", startedAt: action.at } : state;
    case "STOP_REQUESTED":
      return state.status === "listening" ? { status: "stopping" } : state;
    case "RECORDED":
      return state.status === "listening" || state.status === "stopping"
        ? { status: "recorded", recording: action.recording }
        : state;
    case "FAILED":
      return { status: "error", kind: action.kind };
    case "RESET":
      return initialRecorderState;
  }
}

/** Label for the always-visible status pill. */
export function statusLabel(state: RecorderState): string {
  switch (state.status) {
    case "ready":
      return "Ready";
    case "starting":
      return "Starting mic…";
    case "listening":
      return "Listening";
    case "stopping":
      return "Processing";
    case "recorded":
      return "Your turn";
    case "error":
      return "Needs attention";
  }
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
