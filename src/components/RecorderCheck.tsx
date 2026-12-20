"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Recording } from "@/client/recorder";
import { uploadForTranscription } from "@/client/transcribeClient";
import { useRecorder, type StopMode } from "@/client/useRecorder";
import { formatDuration, statusLabel } from "@/client/recorderState";
import { ErrorPanel } from "./ErrorPanel";
import { LevelMeter } from "./LevelMeter";
import { StatusPill } from "./StatusPill";
import { TranscriptPanel, type TranscriptionView } from "./TranscriptPanel";

const STOP_REASON_TEXT = {
  manual: "you tapped Done",
  silence: "you paused",
  "max-duration": "the 2-minute limit was reached",
} as const;

/**
 * Microphone + transcription check (T1.2–T1.3): record with auto end-of-speech / Done / push-to-talk,
 * then upload and show what Whisper heard. The interview loop (T1.4) builds on this.
 */
export function RecorderCheck() {
  const [transcription, setTranscription] = useState<TranscriptionView>({ status: "idle" });

  const transcribe = useCallback(async (recording: Recording) => {
    setTranscription({ status: "loading" });
    const result = await uploadForTranscription(recording.blob, recording.extension);
    setTranscription(result.ok ? { status: "done", result } : { status: "error", failure: result });
  }, []);

  const { state, level, lastRecording, start, stop, reset } = useRecorder({ onRecorded: (r) => void transcribe(r) });
  const [mode, setMode] = useState<StopMode>("auto");
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const [now, setNow] = useState(() => Date.now());

  const listening = state.status === "listening";
  useEffect(() => {
    if (!listening) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [listening]);

  // Local playback of the rep's own recording, kept in memory only and revoked when replaced.
  const playbackUrl = useMemo(() => (lastRecording ? URL.createObjectURL(lastRecording.blob) : null), [lastRecording]);
  useEffect(() => () => {
    if (playbackUrl) URL.revokeObjectURL(playbackUrl);
  }, [playbackUrl]);

  const transcribing = transcription.status === "loading";
  const tone =
    state.status === "listening"
      ? "live"
      : state.status === "error"
        ? "attention"
        : transcribing || state.status === "starting" || state.status === "stopping"
          ? "busy"
          : "idle";
  const pillLabel = transcribing ? "Processing" : statusLabel(state);
  const busy = state.status === "starting" || state.status === "stopping" || transcription.status === "loading";

  return (
    <section className="mt-8 flex flex-1 flex-col">
      <div className="flex items-center justify-between">
        <StatusPill label={pillLabel} tone={tone} />
        {listening && (
          <span className="font-mono text-sm tabular-nums text-muted">{formatDuration(now - state.startedAt)}</span>
        )}
      </div>

      <div className="mt-6 rounded-xl border border-line bg-white p-4">
        <p className="text-base">
          {listening
            ? mode === "auto"
              ? "Tell me how the meeting went. I'll stop when you pause, or tap Done."
              : "Tell me how the meeting went. Tap Done when you've finished."
            : "Mic check: tap Start and talk for a few seconds, as if you were debriefing a meeting."}
        </p>
        {listening && (
          <div className="mt-4">
            <LevelMeter rms={level.rms} isSpeech={level.isSpeech} />
            <p className="mt-2 text-xs text-muted">{level.isSpeech ? "Hearing you" : "Waiting for your voice…"}</p>
          </div>
        )}
      </div>

      {state.status === "error" && (
        <div className="mt-4">
          <ErrorPanel kind={state.kind} onRetry={reset} onType={() => setTyping(true)} />
        </div>
      )}

      {state.status === "recorded" && (
        <div className="mt-4 rounded-xl border border-line bg-white p-4 text-sm">
          <p className="font-medium">
            Recorded {formatDuration(state.recording.durationMs)}. Stopped because {STOP_REASON_TEXT[state.recording.stoppedBy]}.
          </p>
          <p className="mt-1 text-muted">
            Speech detected: {formatDuration(state.recording.speechMs)} · format .{state.recording.extension} ·{" "}
            {Math.round(state.recording.sizeBytes / 1024)} KB
          </p>
          {playbackUrl && <audio className="mt-3 w-full" controls src={playbackUrl} />}
          <p className="mt-2 text-xs text-muted">
            Kept on this phone only. Sent once for transcription, never stored, and discarded when you record again or leave.
          </p>
        </div>
      )}

      {state.status === "recorded" && (
        <TranscriptPanel view={transcription} onRetry={() => lastRecording && void transcribe(lastRecording)} />
      )}

      {typing && (
        <div className="mt-4">
          <label htmlFor="typed" className="text-sm font-medium">
            Type your debrief
          </label>
          <textarea
            id="typed"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            rows={4}
            className="mt-1 w-full rounded-lg border border-line bg-white p-3 text-base"
            placeholder="How did the meeting go?"
          />
        </div>
      )}

      <div className="mt-auto space-y-3 pt-6">
        <label className="flex items-center justify-between rounded-lg border border-line bg-white px-4 py-3 text-sm">
          <span>
            <span className="font-medium">Stop when I pause</span>
            <span className="block text-xs text-muted">Off = tap Done yourself (push-to-talk)</span>
          </span>
          <input
            type="checkbox"
            className="h-5 w-5 accent-brand"
            checked={mode === "auto"}
            disabled={listening || busy}
            onChange={(e) => setMode(e.target.checked ? "auto" : "push-to-talk")}
          />
        </label>

        {listening ? (
          <button
            type="button"
            onClick={stop}
            className="w-full rounded-2xl bg-ink py-5 text-lg font-semibold text-white active:scale-[0.99]"
          >
            Done
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setTranscription({ status: "idle" });
              start("opening", mode);
            }}
            className="w-full rounded-2xl bg-brand py-5 text-lg font-semibold text-white disabled:opacity-60 active:scale-[0.99]"
          >
            {busy ? "One moment…" : state.status === "recorded" ? "Record again" : "Start"}
          </button>
        )}
      </div>
    </section>
  );
}
