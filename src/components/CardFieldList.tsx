"use client";

import { useState } from "react";
import { summaryRows } from "@/client/cardSummary";
import { draftFromCard, type ContextDraft, type FieldDraft } from "@/domain/cardEdits";
import type { CardField, CardFlags, Label, WorkingCard } from "@/domain/visitCard";
import { ContextRow } from "./ContextRow";
import { FieldEditor } from "./FieldEditor";
import { LabelBadge } from "./LabelBadge";
import { PencilIcon } from "./ui/icons";
import { Panel } from "./ui/Panel";

const LEGEND: [Label, string][] = [
  ["EVIDENCE", "the customer said or did it"],
  ["IMPRESSION", "your read"],
  ["UNKNOWN", "not established"],
];

export function LabelLegend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2" aria-label="What the labels mean">
      {LEGEND.map(([label, text]) => (
        <li key={label} className="inline-flex items-center gap-2 text-xs text-muted">
          <LabelBadge label={label} />
          {text}
        </li>
      ))}
    </ul>
  );
}

interface CardFieldListProps {
  card: WorkingCard;
  flags: CardFlags;
  /** Omit both to render read-only (saved visits). */
  onEditField?: (d: FieldDraft) => void;
  onEditContext?: (d: ContextDraft) => void;
}

/** The card's context line and six fields, each with its label, the rep's words and any code-added flags. */
export function CardFieldList({ card, flags, onEditField, onEditContext }: CardFieldListProps) {
  const [editing, setEditing] = useState<CardField | null>(null);
  const editable = Boolean(onEditField);
  return (
    <Panel className="overflow-hidden">
      {editable && <p className="border-b border-line px-5 py-3 text-xs text-muted">Something wrong? Edit any line. The score updates as you correct it.</p>}
      <ContextRow context={card.context} onSave={onEditContext} />
      <ul className="border-t border-line">
        {summaryRows(card).map((row) => (
          <li key={row.field} className="border-b border-line/60 bg-surface-2/40 px-5 py-4 last:border-b-0">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{row.title}</span>
              <span className="flex items-center gap-2">
                <LabelBadge label={row.label} />
                {onEditField && editing !== row.field && (
                  <button
                    type="button"
                    onClick={() => setEditing(row.field)}
                    aria-label={`Edit ${row.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:border-line-strong hover:text-cream"
                  >
                    <PencilIcon />
                  </button>
                )}
              </span>
            </div>
            {onEditField && editing === row.field ? (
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
                <p className={`mt-2 text-[15px] leading-relaxed ${row.value ? "text-cream" : "text-muted"}`}>{row.value ?? "Not established"}</p>
                {row.sourceQuote && <p className="mt-2 border-l-2 border-line-strong pl-3 text-[13px] leading-relaxed text-muted">You said: “{row.sourceQuote}”</p>}
                {flags[row.field]?.includes("editedByRep") && <p className="mt-2 text-xs text-tan">Edited by you after the debrief.</p>}
                {flags[row.field]?.includes("notCustomerWords") && (
                  <p className="mt-2 text-xs text-impression">Marked as your read: no words or action of the customer were reported.</p>
                )}
                {flags[row.field]?.includes("ungrounded") && <p className="mt-2 text-xs text-impression">Marked unknown: the quote wasn&apos;t found in what you said.</p>}
              </>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
