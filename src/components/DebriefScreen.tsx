"use client";

import { useEffect, useState } from "react";
import { lastAgentTurn, lastRepText, progressLabel } from "@/client/debriefSession";
import { formatDuration } from "@/client/recorderState";
import { useDebrief } from "@/client/useDebrief";
import { MAX_QUESTIONS } from "@/domain/questionBudget";
import { CardPreview } from "./CardPreview";
import { ErrorPanel } from "./ErrorPanel";
import { LevelMeter } from "./LevelMeter";
import { StatusPill } from "./StatusPill";

/** The debrief: v0uch asks, the rep answers by voice (or typing), up to 5 questions, read-back, correction, done. */
export function DebriefScreen() {
  const d = useDebrief();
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

  const micError = stage.name === "listening" && rec.status === "error" ? rec.kind : null;
  const status = (() => {
    if (micError) return { label: "Mic problem", tone: "attention" as const };
    switch (stage.name) {
      case "idle":
        return { label: "Ready", tone: "idle" as const };
      case "speaking":
        return { label: "v0uch is speaking", tone: "busy" as const };
      case "listening":
        return rec.status === "listening" ? { label: "Listening", tone: "live" as const } : { label: "Getting the mic…", tone: "busy" as const };
      case "awaiting":
        return { label: "Your turn", tone: "idle" as const };
      case "transcribing":
        return { label: "Hearing you…", tone: "busy" as const };
      case "thinking":
        return { label: "Thinking…", tone: "busy" as const };
      case "error":
        return { label: "Something went wrong", tone: "attention" as const };
      case "done":
        return { label: "Done", tone: "idle" as const };
    }
  })();

  const submitTyped = () => {
    d.answerTyped(typed);
    setTyped("");
    setTyping(false);
  };

  if (!session) {
    return (
      <section className="mt-8 flex flex-1 flex-col">
        <ol className="space-y-2 rounded-xl border border-line bg-white p-4 text-sm">
          <li>1. Tell v0uch how the meeting went, in your own words.</li>
          <li>2. Answer up to 5 short questions. &quot;I don&apos;t know&quot; is a fine answer.</li>
          <li>3. Check the summary, correct anything wrong, and you&apos;re done.</li>
        </ol>
        <p className="mt-3 text-xs text-muted">
          Only your debrief is recorded, never the customer meeting. Audio is sent once for transcription and not stored.
        </p>
        <Controls d={d} />
        <button
          type="button"
          onClick={d.begin}
          className="mt-3 w-full rounded-2xl bg-brand py-5 text-lg font-semibold text-white active:scale-[0.99]"
        >
          Start debrief
        </button>
      </section>
    );
  }

  const agent = lastAgentTurn(session);
  const heard = stage.name === "thinking" ? stage.heard : lastRepText(session);
  const canAnswer = !micError && (stage.name === "listening" || stage.name === "awaiting" || stage.name === "error" || stage.name === "speaking");

  return (
    <section className="mt-6 flex flex-1 flex-col">
      <div className="flex items-center justify-between">
        <StatusPill label={status.label} tone={status.tone} />
        <span className="text-sm text-muted">
          {listening ? <span className="font-mono tabular-nums">{formatDuration(now - rec.startedAt)}</span> : stage.name === "done" ? null : progressLabel(session, MAX_QUESTIONS)}
        </span>
      </div>

      {agent && (
        <div className="mt-5 rounded-xl border border-line bg-white p-4">
          <p className="text-xs font-medium text-muted">v0uch</p>
          <p className="mt-1 text-lg leading-snug" aria-live="polite">
            {agent.text}
          </p>
        </div>
      )}

      {heard && stage.name !== "done" && (
        <div className="mt-3 rounded-xl bg-gray-50 p-3 text-sm">
          <p className="text-xs font-medium text-muted">I heard</p>
          <p className="mt-0.5">{heard}</p>
        </div>
      )}

      {listening && (
        <div className="mt-4">
          <LevelMeter rms={recorder.level.rms} isSpeech={recorder.level.isSpeech} />
          <p className="mt-2 text-xs text-muted">
            {recorder.level.isSpeech ? "Hearing you" : d.stopMode === "auto" ? "I'll stop when you pause, or tap Done." : "Tap Done when you've finished."}
          </p>
        </div>
      )}

      {micError && (
        <div className="mt-4">
          <ErrorPanel kind={micError} onRetry={d.answerAgain} onType={() => setTyping(true)} />
        </div>
      )}

      {stage.name === "error" && (
        <div role="alert" className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm">
          <p className="font-medium text-orange-900">{stage.step === "transcribe" ? "Couldn't transcribe that" : "Couldn't get v0uch's reply"}</p>
          <p className="mt-1 text-orange-900/80">{stage.failure.message}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {stage.failure.retryable && (
              <button type="button" onClick={d.retry} className="rounded-lg bg-orange-700 px-4 py-2 font-medium text-white">
                Try again
              </button>
            )}
            <button type="button" onClick={d.answerAgain} className="rounded-lg border border-orange-300 px-4 py-2 font-medium text-orange-900">
              Say it again
            </button>
          </div>
        </div>
      )}

      {stage.name === "done" && (
        <CardPreview
          session={session}
          finalCard={d.finalCard}
          editable={d.editable}
          onRetry={d.retryCard}
          onEditField={d.editField}
          onEditContext={d.editContext}
          onEditFollowUp={d.editFollowUp}
        />
      )}

      {typing && canAnswer && (
        <div className="mt-4">
          <label htmlFor="typed" className="text-sm font-medium">
            Type your answer
          </label>
          <textarea
            id="typed"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            rows={3}
            className="mt-1 w-full rounded-lg border border-line bg-white p-3 text-base"
          />
          <button
            type="button"
            disabled={!typed.trim()}
            onClick={submitTyped}
            className="mt-2 w-full rounded-xl bg-ink py-3 font-semibold text-white disabled:opacity-50"
          >
            Send answer
          </button>
        </div>
      )}

      <div className="mt-auto space-y-3 pt-6">
        {stage.name !== "done" && <Controls d={d} />}
        {listening ? (
          <button type="button" onClick={recorder.stop} className="w-full rounded-2xl bg-ink py-5 text-lg font-semibold text-white active:scale-[0.99]">
            Done
          </button>
        ) : stage.name === "awaiting" ? (
          <button type="button" onClick={d.answerAgain} className="w-full rounded-2xl bg-brand py-5 text-lg font-semibold text-white">
            Answer
          </button>
        ) : stage.name === "done" ? (
          <button type="button" onClick={d.restart} className="w-full rounded-2xl bg-brand py-5 text-lg font-semibold text-white">
            New debrief
          </button>
        ) : null}
        {stage.name !== "done" && (
          <div className="flex justify-between text-sm">
            <button type="button" onClick={d.restart} className="text-muted underline">
              Start over
            </button>
            {canAnswer && !typing && (
              <button type="button" onClick={() => setTyping(true)} className="text-brand underline">
                Type instead
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function Controls({ d }: { d: ReturnType<typeof useDebrief> }) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
      <label className="flex items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2">
        <span>Stop when I pause</span>
        <input
          type="checkbox"
          className="h-5 w-5 accent-brand"
          checked={d.stopMode === "auto"}
          onChange={(e) => d.setStopMode(e.target.checked ? "auto" : "push-to-talk")}
        />
      </label>
      <label className="flex items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2">
        <span>Speak aloud</span>
        <input type="checkbox" className="h-5 w-5 accent-brand" checked={d.voiceOn} onChange={d.toggleVoice} />
      </label>
    </div>
  );
}
