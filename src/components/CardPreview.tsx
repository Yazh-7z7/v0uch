"use client";

import { latencyRows } from "@/client/debriefSession";
import type { EditableCard, FinalCardState } from "@/client/useDebrief";
import type { ShareChannel } from "@/client/visitStore";
import type { ContextDraft, FieldDraft } from "@/domain/cardEdits";
import { nextBestAction } from "@/domain/nextBestAction";
import { scoreCard } from "@/domain/scoring";
import type { Session } from "@/domain/session";
import { CardFieldList, LabelLegend } from "./CardFieldList";
import { ExportPanel, ShareActions } from "./ExportPanel";
import { FollowUpDraft } from "./FollowUpDraft";
import { NextBestActionPanel, ScorePanel } from "./ScorePanel";
import { Button } from "./ui/Button";
import { Notice } from "./ui/Notice";
import { Eyebrow, Panel } from "./ui/Panel";

interface CardPreviewProps {
  session: Session;
  finalCard: FinalCardState;
  /** null while the final pass is running: the interview card is shown read-only. */
  editable: EditableCard | null;
  onRetry: () => void;
  onRestart: () => void;
  onEditField: (d: FieldDraft) => void;
  onEditContext: (d: ContextDraft) => void;
  onEditFollowUp: (text: string) => void;
  /** The rep opened a share app, copied, or downloaded (recorded in the on-device history). */
  onUse: (channel: ShareChannel) => void;
  /** Close the visit: show the Done screen. */
  onFinish: () => void;
}

/**
 * Visit card after the debrief. Wide screens: score and next step on the left (sticky), the card on the right.
 * Score and NBA are recomputed by domain code on every edit; exports use the edited card.
 */
export function CardPreview({ session, finalCard, editable, onRetry, onRestart, onEditField, onEditContext, onEditFollowUp, onUse, onFinish }: CardPreviewProps) {
  const built = finalCard.status === "ready" ? finalCard.result : null;
  const card = editable?.card ?? session.card;
  const flags = editable?.flags ?? session.flags;
  const score = scoreCard(card, flags);
  const action = nextBestAction(card, score);
  const followUpText = editable?.followUp?.text.trim() ?? "";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="animate-rise">
          <Eyebrow>Debrief finished</Eyebrow>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-cream sm:text-4xl">
            Visit card {!built && <span className="text-lg font-normal text-muted">(from the interview)</span>}
          </h2>
        </div>
        <Button variant="secondary" size="lg" onClick={onRestart}>
          New debrief
        </Button>
      </div>

      {finalCard.status === "loading" && (
        <Panel className="flex items-center gap-3 px-4 py-3" aria-live="polite">
          <svg className="h-4 w-4 flex-none animate-spin text-cream" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M21 12a9 9 0 1 1-9-9" />
          </svg>
          <p className="text-sm text-soft">Building your final card from the whole conversation…</p>
        </Panel>
      )}
      {finalCard.status === "error" && (
        <Notice
          tone={finalCard.failure.code === "PROVIDER_RATE_LIMITED" ? "warning" : "danger"}
          title="Showing the interview card. The final pass and follow-up draft failed."
          actions={
            finalCard.failure.retryable && (
              <Button variant="primary" onClick={onRetry}>
                Try again
              </Button>
            )
          }
        >
          {finalCard.failure.message}
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start">
        <div className="flex flex-col gap-4 lg:sticky lg:top-24">
          <ScorePanel score={score} />
          <NextBestActionPanel action={action} />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <LabelLegend />
          <CardFieldList
            card={card}
            flags={flags}
            onEditField={editable ? onEditField : undefined}
            onEditContext={editable ? onEditContext : undefined}
          />

          {editable?.followUp && (
            <Panel className="flex flex-col gap-5 p-5">
              <FollowUpDraft followUp={editable.followUp} onChange={onEditFollowUp} />
              <ShareActions text={followUpText} onUse={onUse} />
            </Panel>
          )}

          {editable && (
            <Panel className="p-5">
              <ExportPanel session={session} editable={editable} finalCard={finalCard} onUse={onUse} />
            </Panel>
          )}

          <Timings session={session} />

          {editable && (
            <div className="flex flex-col items-stretch gap-3 rounded-2xl border border-line bg-surface/60 p-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted">Saved on this device under Visits. Finish when you&apos;ve sent the follow-up.</p>
              <Button variant="primary" size="lg" onClick={onFinish}>
                Finish visit
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Timings({ session }: { session: Session }) {
  const timings = latencyRows(session);
  return (
    <details className="group rounded-2xl border border-line px-5 py-4 text-sm">
      <summary className="cursor-pointer list-none font-mono text-[11px] uppercase tracking-[0.12em] text-muted hover:text-cream">
        <span className="mr-2 inline-block transition-transform group-open:rotate-90" aria-hidden>
          ›
        </span>
        Turn timings (ms)
      </summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left font-mono text-xs tabular-nums text-soft">
          <thead className="text-muted">
            <tr>
              <th className="py-1 pr-3 font-normal">#</th>
              <th className="py-1 pr-3 font-normal">rec</th>
              <th className="py-1 pr-3 font-normal">stt</th>
              <th className="py-1 pr-3 font-normal">llm</th>
              <th className="py-1 pr-3 font-normal">tts</th>
              <th className="py-1 font-normal">total</th>
            </tr>
          </thead>
          <tbody>
            {timings.map((r) => (
              <tr key={r.turn} className="border-t border-line/60">
                <td className="py-1 pr-3">{r.turn}</td>
                <td className="py-1 pr-3">{r.recordMs ?? (r.endOfSpeech === "typed" ? "typed" : "–")}</td>
                <td className="py-1 pr-3">{r.uploadAndSttMs ?? "–"}</td>
                <td className="py-1 pr-3">{r.llmMs ?? "–"}</td>
                <td className="py-1 pr-3">{r.ttsStartMs ?? "–"}</td>
                <td className="py-1">{r.totalMs ?? "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-muted">total = end of your answer → v0uch starts replying.</p>
      </div>
    </details>
  );
}
