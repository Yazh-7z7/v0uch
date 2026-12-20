"use client";

import { useState } from "react";
import { summaryRows } from "@/client/cardSummary";
import { latencyRows } from "@/client/debriefSession";
import type { EditableCard, FinalCardState } from "@/client/useDebrief";
import { draftFromCard, type ContextDraft, type FieldDraft } from "@/domain/cardEdits";
import { nextBestAction } from "@/domain/nextBestAction";
import { scoreCard } from "@/domain/scoring";
import type { Session } from "@/domain/session";
import type { CardField } from "@/domain/visitCard";
import { ContextRow } from "./ContextRow";
import { ExportPanel } from "./ExportPanel";
import { FieldEditor } from "./FieldEditor";
import { FollowUpDraft } from "./FollowUpDraft";
import { LabelBadge } from "./LabelBadge";
import { ScorePanel } from "./ScorePanel";

interface CardPreviewProps {
  session: Session;
  finalCard: FinalCardState;
  /** null while the final pass is running: the interview card is shown read-only. */
  editable: EditableCard | null;
  onRetry: () => void;
  onEditField: (d: FieldDraft) => void;
  onEditContext: (d: ContextDraft) => void;
  onEditFollowUp: (text: string) => void;
}

/**
 * Visit card after the debrief: reality score, next best action, fields (correctable), follow-up draft (editable).
 * Score and NBA are recomputed by domain code on every edit; exports use the edited card.
 */
export function CardPreview({ session, finalCard, editable, onRetry, onEditField, onEditContext, onEditFollowUp }: CardPreviewProps) {
  const [editing, setEditing] = useState<CardField | null>(null);
  const built = finalCard.status === "ready" ? finalCard.result : null;
  const card = editable?.card ?? session.card;
  const flags = editable?.flags ?? session.flags;
  const rows = summaryRows(card);
  const timings = latencyRows(session);
  const score = scoreCard(card, flags);
  const action = nextBestAction(card, score);
  return (
    <div className="mt-4 space-y-4">
      {finalCard.status === "loading" && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900" aria-live="polite">
          Building your final card from the whole conversation…
        </p>
      )}
      {finalCard.status === "error" && (
        <div role="alert" className="rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm">
          <p className="font-medium text-orange-900">Showing the interview card. The final pass and follow-up draft failed.</p>
          <p className="mt-1 text-orange-900/80">{finalCard.failure.message}</p>
          {finalCard.failure.retryable && (
            <button type="button" onClick={onRetry} className="mt-3 rounded-lg bg-orange-700 px-4 py-2 font-medium text-white">
              Try again
            </button>
          )}
        </div>
      )}
      <ScorePanel score={score} action={action} />
      <div className="rounded-xl border border-line bg-white">
        <h2 className="border-b border-line px-4 py-3 text-base font-semibold">
          Visit card {!built && <span className="font-normal text-muted">(from the interview)</span>}
        </h2>
        {editable && <p className="px-4 pt-2 text-xs text-muted">Something wrong? Tap Edit on any line. The score updates as you correct it.</p>}
        <ContextRow context={card.context} onSave={editable ? onEditContext : undefined} />
        <ul className="divide-y divide-line border-t border-line">
          {rows.map((row) => (
            <li key={row.field} className="px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">{row.title}</span>
                <span className="flex items-center gap-2">
                  <LabelBadge label={row.label} />
                  {editable && editing !== row.field && (
                    <button type="button" className="text-sm text-brand underline" onClick={() => setEditing(row.field)} aria-label={`Edit ${row.title}`}>
                      Edit
                    </button>
                  )}
                </span>
              </div>
              {editing === row.field ? (
                <FieldEditor
                  initial={draftFromCard(card, row.field)}
                  onCancel={() => setEditing(null)}
                  onSave={(d) => {
                    onEditField(d);
                    setEditing(null);
                  }}
                />
              ) : (
                <>
                  <p className={`mt-1 text-sm ${row.value ? "" : "text-muted"}`}>{row.value ?? "Not established"}</p>
                  {row.sourceQuote && <p className="mt-1 text-xs text-muted">You said: “{row.sourceQuote}”</p>}
                  {flags[row.field]?.includes("editedByRep") && <p className="mt-1 text-xs text-muted">Edited by you after the debrief.</p>}
                  {flags[row.field]?.includes("notCustomerWords") && (
                    <p className="mt-1 text-xs text-impression">Marked as your read: no words or action of the customer were reported.</p>
                  )}
                  {flags[row.field]?.includes("ungrounded") && (
                    <p className="mt-1 text-xs text-impression">Marked unknown: the quote wasn&apos;t found in what you said.</p>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      </div>

      {editable?.followUp && <FollowUpDraft followUp={editable.followUp} onChange={onEditFollowUp} />}

      {editable && <ExportPanel session={session} editable={editable} finalCard={finalCard} />}

      <details className="rounded-xl border border-line bg-white px-4 py-3 text-sm">
        <summary className="cursor-pointer font-medium">Turn timings (ms)</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left font-mono text-xs tabular-nums">
            <thead className="text-muted">
              <tr>
                <th className="pr-2">#</th>
                <th className="pr-2">rec</th>
                <th className="pr-2">stt</th>
                <th className="pr-2">llm</th>
                <th className="pr-2">tts</th>
                <th>total</th>
              </tr>
            </thead>
            <tbody>
              {timings.map((r) => (
                <tr key={r.turn}>
                  <td className="pr-2">{r.turn}</td>
                  <td className="pr-2">{r.recordMs ?? (r.endOfSpeech === "typed" ? "typed" : "–")}</td>
                  <td className="pr-2">{r.uploadAndSttMs ?? "–"}</td>
                  <td className="pr-2">{r.llmMs ?? "–"}</td>
                  <td className="pr-2">{r.ttsStartMs ?? "–"}</td>
                  <td>{r.totalMs ?? "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-muted">total = end of your answer → v0uch starts replying.</p>
        </div>
      </details>
    </div>
  );
}
