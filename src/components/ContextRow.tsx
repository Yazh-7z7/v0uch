"use client";

import { useState } from "react";
import type { ContextDraft } from "@/domain/cardEdits";
import type { WorkingCard } from "@/domain/visitCard";

const input = "mt-1.5 w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-base text-cream focus:border-cream focus:outline-none";

/** "Customer and context" (spec card row; not labelled). Use a first name or a made-up reference only. */
export function ContextRow({ context, onSave }: { context: WorkingCard["context"]; onSave?: (d: ContextDraft) => void }) {
  const [editing, setEditing] = useState(false);
  const [d, setD] = useState<ContextDraft>({ customerRef: "", product: "", setting: "" });
  const summary = [context.customerRef, context.product, context.setting].filter(Boolean).join(" · ");

  return (
    <div className="px-5 py-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">Customer and context</span>
        {onSave && !editing && (
          <button
            type="button"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs text-muted hover:border-line-strong hover:text-cream"
            onClick={() => {
              setD({ customerRef: context.customerRef ?? "", product: context.product ?? "", setting: context.setting ?? "" });
              setEditing(true);
            }}
          >
            Edit
          </button>
        )}
      </div>
      {!editing && <p className={`mt-1.5 text-[15px] ${summary ? "text-cream" : "text-muted"}`}>{summary || "Not established"}</p>}
      {editing && onSave && (
        <form
          className="mt-2 space-y-2 animate-rise rounded-xl border border-line bg-surface-2 p-4 text-sm"
          onSubmit={(e) => {
            e.preventDefault();
            onSave(d);
            setEditing(false);
          }}
        >
          <label className="block">
            <span className="text-xs font-medium text-muted">Customer (first name only)</span>
            <input className={input} maxLength={60} value={d.customerRef} onChange={(e) => setD({ ...d, customerRef: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-muted">Product</span>
            <input className={input} maxLength={120} value={d.product} onChange={(e) => setD({ ...d, product: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-muted">Setting</span>
            <input className={input} maxLength={120} value={d.setting} onChange={(e) => setD({ ...d, setting: e.target.value })} />
          </label>
          <div className="flex gap-2">
            <button type="submit" className="min-h-11 flex-1 rounded-xl bg-cream font-semibold text-bg hover:bg-cream-hi">
              Save
            </button>
            <button type="button" onClick={() => setEditing(false)} className="min-h-11 flex-1 rounded-xl border border-line font-medium text-soft hover:text-cream">
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
