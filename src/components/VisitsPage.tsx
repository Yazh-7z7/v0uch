"use client";

import { useState } from "react";
import type { StoredVisit } from "@/client/visitStore";
import { ConfirmDialog } from "./ConfirmDialog";
import { Button, buttonClass } from "./ui/Button";
import { Eyebrow, Panel } from "./ui/Panel";
import { MicIcon } from "./ui/icons";

export const visitTitle = (v: StoredVisit) => v.card.card.context.customerRef ?? "Unnamed customer";
export const visitDate = (v: StoredVisit) =>
  new Date(v.card.meta.startedAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Past visit cards kept on this device, newest first. */
export function VisitsPage({ visits, onClear, onNewDebrief }: { visits: StoredVisit[]; onClear: () => void; onNewDebrief: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const avg = visits.length ? visits.reduce((n, v) => n + v.card.realityScore.total, 0) / visits.length : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="animate-rise">
          <Eyebrow>On this device</Eyebrow>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-cream sm:text-4xl">Visits</h1>
          <p className="mt-2 text-sm text-muted">Stored in this browser only. Nothing is uploaded.</p>
        </div>
        <div className="flex gap-2">
          {visits.length > 0 && (
            <Button variant="ghost" onClick={() => setConfirming(true)}>
              Clear all
            </Button>
          )}
          <Button variant="primary" size="lg" onClick={onNewDebrief}>
            <MicIcon />
            New debrief
          </Button>
        </div>
      </div>

      {visits.length === 0 ? (
        <Panel className="flex flex-col items-center gap-3 px-6 py-14 text-center">
          <p className="text-lg font-medium text-cream">No visits yet</p>
          <p className="max-w-sm text-sm text-muted">Finish a debrief and its visit card appears here, with its reality score and next best action.</p>
        </Panel>
      ) : (
        <>
          <dl className="grid grid-cols-3 overflow-hidden rounded-2xl border border-line bg-surface">
            <Stat label="Visits" value={String(visits.length)} />
            <Stat label="Avg. reality" value={`${avg.toFixed(1)}/5`} border />
            <Stat label="Need a date" value={String(visits.filter((v) => !v.card.realityScore.criteria.find((c) => c.id === 2)?.met).length)} border />
          </dl>
          <ul className="flex flex-col gap-3">
            {visits.map((v) => (
              <li key={v.id}>
                <a
                  href={`#/visits/${v.id}`}
                  className="group flex items-center gap-4 rounded-2xl border border-line bg-surface px-5 py-4 transition-colors hover:border-line-strong"
                >
                  <ScoreChip total={v.card.realityScore.total} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-medium text-cream">{visitTitle(v)}</span>
                      {v.card.card.context.product && <span className="text-sm text-muted">{v.card.card.context.product}</span>}
                    </span>
                    <span className="mt-1 block truncate text-sm text-soft">{v.card.nextBestAction.text}</span>
                    <span className="mt-1 block font-mono text-[11px] text-muted">{visitDate(v)}</span>
                  </span>
                  <span className="text-xl text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-cream" aria-hidden>
                    ›
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
      <a href="#/" className={buttonClass("ghost", "md", "self-start px-0")}>
        ← Home
      </a>

      <ConfirmDialog
        open={confirming}
        title="Delete all visits on this device?"
        body="This removes every saved visit card from this browser. Files you downloaded are not affected. This can't be undone."
        confirmLabel="Delete all"
        cancelLabel="Keep them"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          onClear();
          setConfirming(false);
        }}
      />
    </div>
  );
}

export function ScoreChip({ total }: { total: number }) {
  return (
    <span
      className={`flex h-12 w-12 flex-none flex-col items-center justify-center rounded-xl border font-mono ${total >= 4 ? "border-cream/70 text-cream" : total >= 2 ? "border-line-strong text-soft" : "border-line text-muted"}`}
      aria-label={`Reality score ${total} of 5`}
    >
      <span className="text-lg leading-none">{total}</span>
      <span className="text-[10px] leading-none text-muted">/5</span>
    </span>
  );
}

function Stat({ label, value, border }: { label: string; value: string; border?: boolean }) {
  return (
    <div className={`px-4 py-3 ${border ? "border-l border-line" : ""}`}>
      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">{label}</dt>
      <dd className="mt-1 text-xl font-medium text-cream">{value}</dd>
    </div>
  );
}
