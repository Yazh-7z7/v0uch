"use client";

import { useState } from "react";
import { downloadJson, emailUrl, smsUrl, whatsappUrl } from "@/client/shareLinks";
import type { EditableCard, FinalCardState } from "@/client/useDebrief";
import type { Session } from "@/domain/session";
import { buildSessionLog, buildVisitCardExport, exportFilename } from "@/domain/visitCardExport";
import { Button, buttonClass } from "./ui/Button";
import { DownloadIcon } from "./ui/icons";
import { Eyebrow } from "./ui/Panel";

const FALLBACK_PROMPTS = { interviewer: "interviewer.v2", cardBuilder: "cardBuilder.v2" };

/** Send the follow-up yourself (WhatsApp / SMS / email / copy). */
export function ShareActions({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  if (!text) return null;
  return (
    <div>
      <p className="text-xs text-muted">Opens your app with the message filled in. You choose the contact and press send.</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <a className={buttonClass("primary", "lg", "col-span-3")} href={whatsappUrl(text)} target="_blank" rel="noopener noreferrer">
          WhatsApp
        </a>
        <a className={buttonClass("secondary", "md", "px-2")} href={smsUrl(text)}>
          SMS
        </a>
        <a className={buttonClass("secondary", "md", "px-2")} href={emailUrl(text)}>
          Email
        </a>
        <Button
          className="whitespace-nowrap px-2"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              setTimeout(() => setCopied(false), 2_000);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? "Copied ✓" : "Copy text"}
        </Button>
      </div>
    </div>
  );
}

/** Download the visit card or the session log (JSON, no audio). */
export function ExportPanel({ session, editable, finalCard }: { session: Session; editable: EditableCard; finalCard: FinalCardState }) {
  const meta = finalCard.status === "ready" ? finalCard.result.meta : null;
  const cardExport = () =>
    buildVisitCardExport({
      session,
      card: editable.card,
      flags: editable.flags,
      followUp: editable.followUp,
      cardSource: finalCard.status === "ready" ? finalCard.result.cardSource : "working",
      createdAt: new Date(),
      cardShownAt: editable.shownAt,
      promptVersions: meta?.promptVersions ?? FALLBACK_PROMPTS,
      sttModel: meta?.sttModel ?? null,
      llmModel: meta?.llmModel ?? null,
    });

  return (
    <div>
      <Eyebrow as="h2">Save</Eyebrow>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Button onClick={() => downloadJson(exportFilename("card", session), cardExport())}>
          <DownloadIcon />
          Visit card (JSON)
        </Button>
        <Button
          onClick={() =>
            downloadJson(
              exportFilename("session-log", session),
              buildSessionLog(session, { finishedAt: editable.shownAt, promptVersions: meta?.promptVersions ?? FALLBACK_PROMPTS, card: cardExport() }),
            )
          }
        >
          <DownloadIcon />
          Session log (JSON)
        </Button>
      </div>
      <p className="mt-2 text-xs text-muted">Saved to this device only. No audio is included.</p>
    </div>
  );
}
