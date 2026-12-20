"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { applyContextEdit, applyFieldEdit, type ContextDraft, type FieldDraft } from "@/domain/cardEdits";
import type { FollowUp } from "@/domain/followUp";
import type { Session, TurnLatency } from "@/domain/session";
import type { CardFlags, WorkingCard } from "@/domain/visitCard";
import type { ApiFailure } from "./apiClient";
import { requestFinalCard, type BuiltCardResult } from "./cardClient";
import { createSession, withLastTurnLatency } from "./debriefSession";
import type { Recording } from "./recorder";
import { uploadForTranscription } from "./transcribeClient";
import { BrowserTTS } from "./tts";
import { requestNextTurn } from "./turnClient";
import { useRecorder, type StopMode } from "./useRecorder";

export type DebriefStage =
  | { name: "idle" }
  | { name: "speaking" }
  | { name: "listening" } // recorder owns the details (starting/listening/stopping/error)
  | { name: "awaiting" } // waiting for the rep to tap Answer (voice off, or after an error)
  | { name: "transcribing" }
  | { name: "thinking"; heard: string }
  | { name: "error"; step: "transcribe" | "turn"; failure: ApiFailure }
  | { name: "done" };

const CARD_RATE_LIMIT_RETRY_MS = 15_000;

export type FinalCardState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; result: BuiltCardResult }
  | { status: "error"; failure: ApiFailure };

/** The card the rep is looking at and may correct (T2.3). Score/NBA are derived from it by domain code. */
export interface EditableCard {
  card: WorkingCard;
  flags: CardFlags;
  /** null when the final pass failed (no draft yet). */
  followUp: FollowUp | null;
  /** When the card first appeared (for debriefDurationMs: Start → card shown). */
  shownAt: Date;
}

/**
 * The turn-based voice loop (ARCHITECTURE §4): speak → listen → transcribe → /api/turn → speak …
 * Holds UI state only; every interview rule lives in DebriefService on the server.
 */
export function useDebrief() {
  const tts = useMemo(() => new BrowserTTS(), []);
  const [session, setSessionState] = useState<Session | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const setSession = useCallback((s: Session | null) => {
    sessionRef.current = s;
    setSessionState(s);
  }, []);
  const [stage, setStage] = useState<DebriefStage>({ name: "idle" });
  const [finalCard, setFinalCard] = useState<FinalCardState>({ status: "idle" });
  const [editable, setEditable] = useState<EditableCard | null>(null);
  const [stopMode, setStopMode] = useState<StopMode>("auto");
  const [voiceOn, setVoiceOn] = useState(true);
  const stopModeRef = useRef(stopMode);
  useEffect(() => {
    stopModeRef.current = stopMode;
  }, [stopMode]);
  const generation = useRef(0); // bumps on restart so late async results are ignored
  /** What "Try again" re-sends after an error: the same audio, or the same answer text. */
  const retryRef = useRef<
    { step: "transcribe"; recording: Recording } | { step: "turn"; text: string; repLatency: TurnLatency; since: number } | null
  >(null);

  const onRecordedRef = useRef<(r: Recording) => void>(() => undefined);
  const recorder = useRecorder({ onRecorded: (r) => onRecordedRef.current(r) });
  const { start: startRecorder, reset: resetRecorder } = recorder;

  const listen = useCallback(
    (phase: "opening" | "answer") => {
      setStage({ name: "listening" });
      startRecorder(phase, stopModeRef.current);
    },
    [startRecorder],
  );

  /** Say the agent's line (text is on screen regardless), then hand the mic back to the rep. */
  const sayThenListen = useCallback(
    async (s: Session, text: string, gen: number, timing?: { since: number; llmMs?: number }) => {
      setStage({ name: "speaking" });
      const { startedAfterMs, done } = await tts.speak(text, s.language);
      if (gen !== generation.current) return;
      if (timing) {
        const latency: TurnLatency = {
          ttsStartMs: startedAfterMs,
          totalMs: Math.round(performance.now() - timing.since),
          ...(timing.llmMs !== undefined ? { llmMs: timing.llmMs } : {}),
        };
        setSession(withLastTurnLatency(s, latency));
      }
      await done;
      if (gen !== generation.current) return;
      if (s.phase === "final") setStage({ name: "done" });
      else listen(s.phase === "opening" ? "opening" : "answer");
    },
    [tts, listen, setSession],
  );

  /** Final extraction pass (T2.2). Started as soon as the session is final, while the closing line is spoken. */
  const buildCard = useCallback(async (s: Session) => {
    const gen = generation.current;
    setFinalCard({ status: "loading" });
    let result = await requestFinalCard(s);
    if (gen !== generation.current) return;
    // Free-tier per-minute limits: the closing turn often uses up the minute. Wait it out once, automatically.
    if (!result.ok && result.code === "PROVIDER_RATE_LIMITED" && result.retryable) {
      await new Promise((r) => setTimeout(r, CARD_RATE_LIMIT_RETRY_MS));
      if (gen !== generation.current) return;
      result = await requestFinalCard(s);
      if (gen !== generation.current) return;
    }
    if (result.ok) {
      setFinalCard({ status: "ready", result });
      // After a failed pass + retry, keep any corrections the rep already made; take only the new draft.
      setEditable((prev) =>
        prev && Object.values(prev.flags).some((f) => f?.includes("editedByRep"))
          ? { ...prev, followUp: result.followUp }
          : { card: result.card, flags: result.flags, followUp: result.followUp, shownAt: prev?.shownAt ?? new Date() },
      );
    } else {
      setFinalCard({ status: "error", failure: result });
      // Keep the interview's card editable; don't discard edits made before a retry.
      setEditable((prev) => prev ?? { card: s.card, flags: s.flags, followUp: null, shownAt: new Date() });
    }
  }, []);

  const editField = useCallback((draft: FieldDraft) => {
    setEditable((e) => {
      if (!e) return e;
      const r = applyFieldEdit(e.card, e.flags, draft);
      return r.changed ? { ...e, card: r.card, flags: r.flags } : e;
    });
  }, []);
  const editContext = useCallback((draft: ContextDraft) => {
    setEditable((e) => (e ? { ...e, card: applyContextEdit(e.card, draft) } : e));
  }, []);
  const editFollowUp = useCallback((text: string) => {
    setEditable((e) => (e?.followUp ? { ...e, followUp: { ...e.followUp, text, editedByRep: true } } : e));
  }, []);

  const submitAnswer = useCallback(
    async (text: string, repLatency: TurnLatency, since: number) => {
      const current = sessionRef.current;
      if (!current) return;
      const gen = generation.current;
      setStage({ name: "thinking", heard: text });
      const result = await requestNextTurn(current, text, repLatency);
      if (gen !== generation.current) return;
      if (!result.ok) {
        retryRef.current = { step: "turn", text, repLatency, since };
        setStage({ name: "error", step: "turn", failure: result });
        return;
      }
      setSession(result.session);
      if (result.session.phase === "final") void buildCard(result.session);
      await sayThenListen(result.session, result.agentTurn.text, gen, { since, llmMs: result.llmMs });
    },
    [sayThenListen, setSession, buildCard],
  );

  const transcribe = useCallback(
    async (recording: Recording) => {
      const gen = generation.current;
      const since = performance.now(); // response latency is measured from the end of the rep's speech
      setStage({ name: "transcribing" });
      const result = await uploadForTranscription(recording.blob, recording.extension);
      if (gen !== generation.current) return;
      if (!result.ok) {
        retryRef.current = { step: "transcribe", recording };
        setStage({ name: "error", step: "transcribe", failure: result });
        return;
      }
      await submitAnswer(
        result.text,
        {
          recordMs: Math.round(recording.durationMs),
          endOfSpeech: recording.stoppedBy,
          uploadAndSttMs: result.uploadAndSttMs,
          sttMs: result.sttMs,
        },
        since,
      );
    },
    [submitAnswer],
  );
  useEffect(() => {
    onRecordedRef.current = (r) => void transcribe(r);
  }, [transcribe]);

  /** Must run inside the Start tap (iOS audio unlock). */
  const begin = useCallback(() => {
    generation.current += 1;
    tts.setMuted(!voiceOn);
    tts.unlock();
    const s = createSession(crypto.randomUUID(), new Date());
    setSession(s);
    void sayThenListen(s, s.turns[0]!.text, generation.current);
  }, [tts, voiceOn, sayThenListen, setSession]);

  const answerTyped = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      tts.cancel();
      resetRecorder();
      void submitAnswer(text.trim(), { endOfSpeech: "typed" }, performance.now());
    },
    [tts, resetRecorder, submitAnswer],
  );

  const answerAgain = useCallback(() => {
    const s = sessionRef.current;
    resetRecorder();
    if (s) listen(s.phase === "opening" ? "opening" : "answer");
  }, [listen, resetRecorder]);

  const retryCard = useCallback(() => {
    if (sessionRef.current) void buildCard(sessionRef.current);
  }, [buildCard]);

  const retry = useCallback(() => {
    const r = retryRef.current;
    if (r?.step === "transcribe") void transcribe(r.recording);
    else if (r?.step === "turn") void submitAnswer(r.text, r.repLatency, r.since);
  }, [transcribe, submitAnswer]);

  const restart = useCallback(() => {
    generation.current += 1;
    tts.cancel();
    resetRecorder();
    setSession(null);
    setFinalCard({ status: "idle" });
    setEditable(null);
    setStage({ name: "idle" });
  }, [tts, resetRecorder, setSession]);

  const toggleVoice = useCallback(() => {
    setVoiceOn((on) => {
      tts.setMuted(on);
      return !on;
    });
  }, [tts]);

  useEffect(() => () => tts.cancel(), [tts]);

  return { session, stage, finalCard, retryCard, editable, editField, editContext, editFollowUp, recorder, stopMode, setStopMode, voiceOn, toggleVoice, begin, answerTyped, answerAgain, retry, restart };
}
