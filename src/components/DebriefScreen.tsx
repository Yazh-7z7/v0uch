"use client";

import { useEffect, useState } from "react";
import { lastAgentTurn, lastRepText } from "@/client/debriefSession";
import { formatDuration } from "@/client/recorderState";
import type { useDebrief } from "@/client/useDebrief";
import type { ShareChannel, StoredVisit } from "@/client/visitStore";
import { MAX_QUESTIONS } from "@/domain/questionBudget";
import type { Session } from "@/domain/session";
import { CardPreview } from "./CardPreview";
import { ConversationLog } from "./ConversationLog";
import { ErrorPanel } from "./ErrorPanel";
import { DoneScreen } from "./DoneScreen";
import { Landing } from "./Landing";
import { QuestionProgress } from "./QuestionProgress";
import { StatusPill } from "./StatusPill";
import { Button } from "./ui/Button";
import { Notice } from "./ui/Notice";
import { Eyebrow, Panel } from "./ui/Panel";
import { KeyboardIcon, MicIcon } from "./ui/icons";
import { VoiceOrb, type OrbMode } from "./VoiceOrb";

export type Debrief = ReturnType<typeof useDebrief>;

interface DebriefScreenProps {
  d: Debrief;
  /** Start a new debrief (from the landing panel). */
  onStart: () => void;
  /** "Start over" mid-interview: the shell asks before discarding. */
  onRequestRestart: () => void;
  /** Card screen "New debrief": the card is already saved, so no confirmation. */
  onNewDebrief: () => void;
  onUse: (channel: ShareChannel) => void;
  onFinish: () => void;
  /** Set once the rep taps Finish visit. */
  finishedVisit: StoredVisit | null;
  recent: StoredVisit[];
}

const questionsAsked = (s: Session) => s.turns.filter((t) => t.role === "agent" && t.kind === "question").length;

/** The debrief: v0uch asks, the rep answers by voice (or typing), up to 5 questions, read-back, correction, done. */
export function DebriefScreen({ d, onStart, onRequestRestart, onNewDebrief, onUse, onFinish, finishedVisit, recent }: DebriefScreenProps) {
  const { session, stage, recorder } = d;
  const rec = recorder.state;
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const [now, setNow] = useState(() => Date.now());

  const listening = stage.name === "listening" && rec.status === "listening";
  useEffect(() => {
    if (!listening) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [listening]);

  if (!session) return <Landing onStart={onStart} controls={<Controls d={d} />} recent={recent} />;

  if (stage.name === "done" && finishedVisit) return <DoneScreen visit={finishedVisit} onNewDebrief={onNewDebrief} />;

  if (stage.name === "done") {
    return (
      <CardPreview
        session={session}
        finalCard={d.finalCard}
        editable={d.editable}
        onRetry={d.retryCard}
        onRestart={onNewDebrief}
        onEditField={d.editField}
        onEditContext={d.editContext}
        onEditFollowUp={d.editFollowUp}
        onUse={onUse}
        onFinish={onFinish}
      />
    );
  }

  const micError = stage.name === "listening" && rec.status === "error" ? rec.kind : null;
  const status = statusFor(stage.name, rec.status, Boolean(micError));
  const agent = lastAgentTurn(session);
  const heard = stage.name === "thinking" ? stage.heard : lastRepText(session);
  const canAnswer = !micError && (stage.name === "listening" || stage.name === "awaiting" || stage.name === "error" || stage.name === "speaking");
  const orb: OrbMode = listening ? "listening" : stage.name === "speaking" ? "speaking" : stage.name === "thinking" || stage.name === "transcribing" ? "thinking" : "idle";
  const hint = listening
    ? recorder.level.isSpeech
      ? "Hearing you"
      : d.stopMode === "auto"
        ? "I'll stop when you pause, or tap Done."
        : "Tap Done when you've finished."
    : null;

  const submitTyped = () => {
    d.answerTyped(typed);
    setTyped("");
    setTyping(false);
  };

  return (
    <div className="grid flex-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="flex min-w-0 flex-col">
        <div className="flex items-center justify-between gap-3">
          <StatusPill label={status.label} tone={status.tone} />
          {listening && <span className="font-mono text-sm tabular-nums text-muted">{formatDuration(now - rec.startedAt)}</span>}
        </div>

        <div className="mt-6">
          <QuestionProgress asked={questionsAsked(session)} max={MAX_QUESTIONS} />
        </div>

        {agent && (
          <div className="mt-8 animate-rise" key={agent.text}>
            <Eyebrow className="text-cream">v0uch</Eyebrow>
            <p className="mt-3 max-w-3xl text-2xl font-medium leading-snug tracking-tight text-cream sm:text-3xl" aria-live="polite">
              {agent.text}
            </p>
          </div>
        )}

        <div className="flex flex-1 items-center justify-center py-8">
          <VoiceOrb mode={orb} rms={recorder.level.rms} isSpeech={recorder.level.isSpeech} />
        </div>
        {hint && <p className="-mt-4 mb-6 text-center text-sm text-muted">{hint}</p>}

        <div className="flex flex-col gap-4">
          {heard && (
            <Panel className="px-4 py-3">
              <Eyebrow>I heard</Eyebrow>
              <p className="mt-1.5 text-[15px] leading-relaxed text-soft">“{heard}”</p>
            </Panel>
          )}

          {micError && <ErrorPanel kind={micError} onRetry={d.answerAgain} onType={() => setTyping(true)} />}

          {stage.name === "error" && (
            <Notice
              tone={stage.failure.code === "PROVIDER_RATE_LIMITED" ? "warning" : "danger"}
              title={stage.step === "transcribe" ? "Couldn't transcribe that" : "Couldn't get v0uch's reply"}
              actions={
                <>
                  {stage.failure.retryable && (
                    <Button variant="primary" onClick={d.retry}>
                      Try again
                    </Button>
                  )}
                  <Button onClick={d.answerAgain}>Say it again</Button>
                </>
              }
            >
              {stage.failure.message}
            </Notice>
          )}

          {typing && canAnswer && (
            <Panel className="animate-rise p-4">
              <label htmlFor="typed" className="text-sm font-medium text-cream">
                Type your answer
              </label>
              <textarea
                id="typed"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                rows={3}
                autoFocus
                className="mt-2 w-full rounded-xl border border-line bg-bg p-3 text-base text-cream placeholder:text-muted focus:border-cream focus:outline-none"
              />
              <div className="mt-3 flex gap-2">
                <Button variant="primary" className="flex-1" disabled={!typed.trim()} onClick={submitTyped}>
                  Send answer
                </Button>
                <Button onClick={() => setTyping(false)}>Cancel</Button>
              </div>
            </Panel>
          )}

          <div className="flex items-stretch gap-3">
            {canAnswer && !typing && (
              <Button size="xl" onClick={() => setTyping(true)} aria-label="Type instead">
                <KeyboardIcon />
                <span className="hidden sm:inline">Type instead</span>
              </Button>
            )}
            {listening ? (
              <Button variant="primary" size="xl" className="flex-1" onClick={recorder.stop}>
                <span className="h-3 w-3 rounded-[3px] bg-bg" aria-hidden />
                Done
              </Button>
            ) : stage.name === "awaiting" ? (
              <Button variant="primary" size="xl" className="flex-1" onClick={d.answerAgain}>
                <MicIcon />
                Answer
              </Button>
            ) : (
              <div className="flex min-h-14 flex-1 items-center justify-center rounded-xl border border-dashed border-line px-4 text-sm text-muted" aria-hidden>
                {stage.name === "speaking" ? "v0uch is speaking…" : "One moment…"}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Controls d={d} />
            <Button variant="ghost" onClick={onRequestRestart} className="underline underline-offset-4">
              Start over
            </Button>
          </div>
        </div>
      </section>

      <aside className="hidden lg:block">
        <Panel className="sticky top-24 max-h-[calc(100dvh-8rem)] overflow-y-auto p-5">
          <ConversationLog session={session} />
        </Panel>
      </aside>
    </div>
  );
}

function statusFor(stage: string, recStatus: string, micError: boolean): { label: string; tone: "idle" | "live" | "busy" | "attention" } {
  if (micError) return { label: "Mic problem", tone: "attention" };
  switch (stage) {
    case "speaking":
      return { label: "v0uch is speaking", tone: "busy" };
    case "listening":
      return recStatus === "listening" ? { label: "Listening", tone: "live" } : { label: "Getting the mic…", tone: "busy" };
    case "awaiting":
      return { label: "Your turn", tone: "idle" };
    case "transcribing":
      return { label: "Hearing you…", tone: "busy" };
    case "thinking":
      return { label: "Thinking…", tone: "busy" };
    case "error":
      return { label: "Something went wrong", tone: "attention" };
    default:
      return { label: "Ready", tone: "idle" };
  }
}

function Controls({ d }: { d: Debrief }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
      <Toggle label="Stop when I pause" checked={d.stopMode === "auto"} onChange={(on) => d.setStopMode(on ? "auto" : "push-to-talk")} />
      <Toggle label="Speak aloud" checked={d.voiceOn} onChange={() => d.toggleVoice()} />
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 hover:text-cream">
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        className="relative h-5 w-9 rounded-full border border-line-strong bg-surface transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-3.5 after:w-3.5 after:rounded-full after:bg-muted after:transition-transform peer-checked:border-cream peer-checked:bg-cream/15 peer-checked:after:translate-x-4 peer-checked:after:bg-cream peer-focus-visible:outline-2 peer-focus-visible:outline-cream"
        aria-hidden
      />
      {label}
    </label>
  );
}
