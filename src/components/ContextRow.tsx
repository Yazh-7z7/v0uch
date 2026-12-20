"use client";

import { useState } from "react";
import type { ContextDraft } from "@/domain/cardEdits";
import type { WorkingCard } from "@/domain/visitCard";

const input = "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-base";

/** "Customer and context" (spec card row; not labelled). Use a first name or a made-up reference only. */
export function ContextRow({ context, onSave }: { context: WorkingCard["context"]; onSave?: (d: ContextDraft) => void }) {
  const [editing, setEditing] = useState(false);
  const [d, setD] = useState<ContextDraft>({ customerRef: "", product: "", setting: "" });
  const summary = [context.customerRef, context.product, context.setting].filter(Boolean).join(" · ");

  return (
    <div className="px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">Customer and context</span>
        {onSave && !editing && (
          <button
            type="button"
            className="text-sm text-brand underline"
            onClick={() => {
              setD({ customerRef: context.customerRef ?? "", product: context.product ?? "", setting: context.setting ?? "" });
              setEditing(true);
            }}
          >
            Edit
          </button>
        )}
      </div>
      {!editing && <p className={`mt-1 text-sm ${summary ? "" : "text-muted"}`}>{summary || "Not established"}</p>}
      {editing && onSave && (
        <form
          className="mt-2 space-y-2 rounded-lg bg-gray-50 p-3 text-sm"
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
            <button type="submit" className="flex-1 rounded-lg bg-ink py-2 font-semibold text-white">
              Save
            </button>
            <button type="button" onClick={() => setEditing(false)} className="flex-1 rounded-lg border border-line py-2 font-medium">
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
