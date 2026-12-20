"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { END_OF_SPEECH_DEFAULTS, type DebriefPhase } from "./endOfSpeech";
import { MicRecorder, type Recording } from "./recorder";
import { classifyMediaError } from "./recorderErrors";
import { initialRecorderState, recorderReducer } from "./recorderState";

export type StopMode = "auto" | "push-to-talk";

const MAX_DURATION_MS = 120_000;
const MIN_DURATION_MS = 500;

export interface UseRecorderOptions {
  /** Called once per successful recording (e.g. to upload it for transcription). */
  onRecorded?: (recording: Recording) => void;
}

export function useRecorder(options: UseRecorderOptions = {}) {
  const [state, dispatch] = useReducer(recorderReducer, initialRecorderState);
  const onRecordedRef = useRef(options.onRecorded);
  useEffect(() => {
    onRecordedRef.current = options.onRecorded;
  });
  const [level, setLevel] = useState({ rms: 0, isSpeech: false });
  const recorderRef = useRef<MicRecorder | null>(null);
  const [lastRecording, setLastRecording] = useState<Recording | null>(null);

  const finish = useCallback((promise: Promise<Recording>) => {
    promise.then(
      (recording) => {
        setLastRecording(recording);
        dispatch({
          type: "RECORDED",
          recording: {
            durationMs: recording.durationMs,
            speechMs: recording.speechMs,
            extension: recording.extension,
            mimeType: recording.mimeType,
            sizeBytes: recording.blob.size,
            stoppedBy: recording.stoppedBy,
          },
        });
        onRecordedRef.current?.(recording);
      },
      (error: unknown) => dispatch({ type: "FAILED", kind: classifyMediaError(error) }),
    );
    recorderRef.current = null;
    setLevel({ rms: 0, isSpeech: false });
  }, []);

  const start = useCallback(
    (phase: DebriefPhase, mode: StopMode) => {
      dispatch({ type: "START_REQUESTED" });
      setLastRecording(null);
      const recorder = new MicRecorder({
        endOfSpeech: mode === "auto" ? END_OF_SPEECH_DEFAULTS[phase] : null,
        maxDurationMs: MAX_DURATION_MS,
        minDurationMs: MIN_DURATION_MS,
        onLevel: (rms, isSpeech) => setLevel({ rms, isSpeech }),
        onAutoStop: () => {
          dispatch({ type: "STOP_REQUESTED" });
          finish(recorder.stop());
        },
      });
      recorderRef.current = recorder;
      recorder.start().then(
        () => dispatch({ type: "STARTED", at: Date.now() }),
        (error: unknown) => {
          recorderRef.current = null;
          dispatch({ type: "FAILED", kind: classifyMediaError(error) });
        },
      );
    },
    [finish],
  );

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (!recorder) return;
    dispatch({ type: "STOP_REQUESTED" });
    finish(recorder.stop("manual"));
  }, [finish]);

  const reset = useCallback(() => {
    recorderRef.current?.cancel();
    recorderRef.current = null;
    setLastRecording(null);
    dispatch({ type: "RESET" });
  }, []);

  // Release the microphone if the component unmounts mid-recording.
  useEffect(() => () => recorderRef.current?.cancel(), []);

  return { state, level, lastRecording, start, stop, reset };
}
