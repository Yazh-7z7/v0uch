"use client";

import { useState } from "react";
import { downloadJson } from "@/client/shareLinks";
import { exportFilename } from "@/domain/visitCardExport";
import { channelLabel, type ShareChannel, type StoredVisit } from "@/client/visitStore";
import { CardFieldList, LabelLegend } from "./CardFieldList";
import { ConfirmDialog } from "./ConfirmDialog";
import { ShareActions } from "./ExportPanel";
import { NextBestActionPanel, ScorePanel } from "./ScorePanel";
import { visitDate, visitTitle } from "./VisitsPage";
import { Button, buttonClass } from "./ui/Button";
import { DownloadIcon } from "./ui/icons";
import { Eyebrow, Panel } from "./ui/Panel";

/** A saved visit card, read-only (corrections happen right after the debrief, while it's fresh). */
export function VisitDetail({ visit, onUse, onDelete }: { visit: StoredVisit; onUse: (c: ShareChannel) => void; onDelete: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const { card } = visit;
  const followUp = card.followUp?.text.trim() ?? "";

  return (
    <div className="flex flex-col gap-6">
      <a href="#/visits" className={buttonClass("ghost", "md", "self-start px-0")}>
        ← All visits
      </a>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="animate-rise">
          <Eyebrow>{visitDate(visit)}</Eyebrow>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-cream sm:text-4xl">{visitTitle(visit)}</h1>
          <p className="mt-2 text-sm text-muted">
            {[card.card.context.product, `${card.meta.questionsAsked} questions`, card.meta.cardSource === "working" ? "interview card" : null].filter(Boolean).join(" · ")}
          </p>
        </div>
        <Button variant="ghost" onClick={() => setConfirming(true)}>
          Delete visit
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start">
        <div className="flex flex-col gap-4 lg:sticky lg:top-24">
          <ScorePanel score={card.realityScore} />
          <NextBestActionPanel action={card.nextBestAction} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <LabelLegend />
          <CardFieldList card={card.card} flags={card.flags} />

          {followUp && (
            <Panel className="flex flex-col gap-4 p-5">
              <div>
                <Eyebrow as="h2">Follow-up message</Eyebrow>
                <p className="mt-3 whitespace-pre-wrap rounded-xl border border-line bg-bg p-4 text-[15px] leading-relaxed text-cream">{followUp}</p>
              </div>
              <ShareActions text={followUp} onUse={onUse} />
            </Panel>
          )}

          <Panel className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted">{visit.usedVia.length ? visit.usedVia.map(channelLabel).join(" · ") : "Not shared or downloaded yet."}</p>
            <Button
              onClick={() => {
                downloadJson(exportFilename("card", { id: card.meta.sessionId, startedAt: card.meta.startedAt }), card);
                onUse("card-json");
              }}
            >
              <DownloadIcon />
              Visit card (JSON)
            </Button>
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        open={confirming}
        title="Delete this visit?"
        body="The card is removed from this browser. Files you downloaded are not affected."
        confirmLabel="Delete"
        cancelLabel="Keep it"
        onCancel={() => setConfirming(false)}
        onConfirm={onDelete}
      />
    </div>
  );
}
