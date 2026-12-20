"use client";

import { useState } from "react";
import type { FieldDraft } from "@/domain/cardEdits";
import { LABELS, type Label } from "@/domain/visitCard";

const LABEL_TEXT: Record<Label, string> = { EVIDENCE: "Evidence", IMPRESSION: "Impression", UNKNOWN: "Unknown" };
const LABEL_HELP: Record<Label, string> = {
  EVIDENCE: "The customer said or did this.",
  IMPRESSION: "This is my read.",
  UNKNOWN: "Not discussed or I don't know.",
};

const input = "mt-1.5 w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-base text-cream focus:border-cream focus:outline-none";

/** Inline editor for one card field. The rules for what an edit does live in domain/cardEdits.ts. */
export function FieldEditor({ initial, onSave, onCancel }: { initial: FieldDraft; onSave: (d: FieldDraft) => void; onCancel: () => void }) {
  const [d, setD] = useState<FieldDraft>(initial);
  const set = (patch: Partial<FieldDraft>) => setD((prev) => ({ ...prev, ...patch }) as FieldDraft);

  return (
    <form
      className="mt-2 space-y-3 animate-rise rounded-xl border border-line bg-surface-2 p-4 text-sm"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(d);
      }}
    >
      <fieldset>
        <legend className="text-xs font-medium text-muted">Label</legend>
        <div className="mt-1 grid grid-cols-3 gap-1" role="radiogroup">
          {LABELS.map((l) => (
            <label key={l} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-2 text-center transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-cream ${d.label === l ? "border-cream bg-cream text-bg font-semibold" : "border-line text-soft hover:border-line-strong"}`}>
              <input type="radio" className="sr-only" name="label" checked={d.label === l} onChange={() => set({ label: l })} />
              {LABEL_TEXT[l]}
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-muted">{LABEL_HELP[d.label]}</p>
      </fieldset>

      {d.label !== "UNKNOWN" && <Fields d={d} set={set} />}

      <div className="flex gap-2">
        <button type="submit" className="min-h-11 flex-1 rounded-xl bg-cream font-semibold text-bg hover:bg-cream-hi">
          Save
        </button>
        <button type="button" onClick={onCancel} className="min-h-11 flex-1 rounded-xl border border-line font-medium text-soft hover:text-cream">
          Cancel
        </button>
      </div>
    </form>
  );
}

function Fields({ d, set }: { d: FieldDraft; set: (p: Partial<FieldDraft>) => void }) {
  switch (d.field) {
    case "interest":
      return (
        <>
          <label className="block">
            <span className="text-xs font-medium text-muted">Their words</span>
            <textarea className={input} rows={2} maxLength={600} value={d.quote} onChange={(e) => set({ quote: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-muted">Do their words show interest?</span>
            <select className={input} value={d.signal ?? ""} onChange={(e) => set({ signal: (e.target.value || null) as typeof d.signal })}>
              <option value="">Not sure</option>
              <option value="positive">Yes, clear interest</option>
              <option value="neutral_or_hedge">Non-committal (&quot;we&apos;ll see&quot;)</option>
              <option value="negative">No, reluctant</option>
            </select>
          </label>
        </>
      );
    case "nextStep":
      return (
        <>
          <label className="block">
            <span className="text-xs font-medium text-muted">Next step</span>
            <input className={input} maxLength={600} value={d.action} onChange={(e) => set({ action: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-muted">Date</span>
            <input className={input} maxLength={100} value={d.date} onChange={(e) => set({ date: e.target.value })} placeholder="e.g. Friday 11 am" />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-muted">Who proposed the date?</span>
            <select className={input} value={d.dateProposedBy ?? ""} onChange={(e) => set({ dateProposedBy: (e.target.value || null) as typeof d.dateProposedBy })}>
              <option value="">Not sure</option>
              <option value="customer">The customer</option>
              <option value="agreed">I did, and the customer said yes</option>
              <option value="rep">I did; they didn&apos;t clearly agree</option>
            </select>
          </label>
        </>
      );
    case "decisionMakers":
      return (
        <>
          <label className="block">
            <span className="text-xs font-medium text-muted">Who decides (separate with commas)</span>
            <input className={input} value={d.people} onChange={(e) => set({ people: e.target.value })} />
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="h-5 w-5 accent-[var(--color-cream)]" checked={!d.othersUnknown} onChange={(e) => set({ othersUnknown: !e.target.checked })} />
            <span className="text-soft">That&apos;s everyone who decides</span>
          </label>
        </>
      );
    case "objection":
    case "repPromise":
      return (
        <label className="block">
          <span className="text-xs font-medium text-muted">{d.field === "objection" ? "Their main concern" : "What you promised"}</span>
          <textarea className={input} rows={2} maxLength={600} value={d.text} onChange={(e) => set({ text: e.target.value })} />
        </label>
      );
    case "customerActions":
      return (
        <label className="block">
          <span className="text-xs font-medium text-muted">What the customer did (one per line)</span>
          <textarea className={input} rows={2} value={d.actions} onChange={(e) => set({ actions: e.target.value })} />
        </label>
      );
  }
}
