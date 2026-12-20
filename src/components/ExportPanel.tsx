"use client";

import { useState } from "react";
import { downloadJson, emailUrl, smsUrl, whatsappUrl } from "@/client/shareLinks";
import type { EditableCard, FinalCardState } from "@/client/useDebrief";
import type { Session } from "@/domain/session";
import { buildSessionLog, buildVisitCardExport, exportFilename } from "@/domain/visitCardExport";

const FALLBACK_PROMPTS = { interviewer: "interviewer.v2", cardBuilder: "cardBuilder.v2" };

/** Send the follow-up yourself (WhatsApp / SMS / email / copy) and download the card or the session log. */
export function ExportPanel({ session, editable, finalCard }: { session: Session; editable: EditableCard; finalCard: FinalCardState }) {
  const [copied, setCopied] = useState(false);
  const meta = finalCard.status === "ready" ? finalCard.result.meta : null;
  const text = editable.followUp?.text.trim() ?? "";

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

  const link = "flex items-center justify-center rounded-lg border border-line bg-white py-3 text-sm font-medium";
  return (
    <div className="space-y-3 rounded-xl border border-line bg-white px-4 py-3">
      {text && (
        <div>
          <h2 className="text-base font-semibold">Send the follow-up</h2>
          <p className="mt-0.5 text-xs text-muted">Opens your app with the message filled in. You choose the contact and press send.</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <a className={`${link} border-emerald-300 text-evidence`} href={whatsappUrl(text)} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
            <a className={link} href={smsUrl(text)}>
              SMS
            </a>
            <a className={link} href={emailUrl(text)}>
              Email
            </a>
            <button
              type="button"
              className={link}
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
              {copied ? "Copied" : "Copy text"}
            </button>
          </div>
        </div>
      )}
      <div>
        <h2 className="text-base font-semibold">Save</h2>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" className={link} onClick={() => downloadJson(exportFilename("card", session), cardExport())}>
            Visit card (JSON)
          </button>
          <button
            type="button"
            className={link}
            onClick={() =>
              downloadJson(
                exportFilename("session-log", session),
                buildSessionLog(session, { finishedAt: editable.shownAt, promptVersions: meta?.promptVersions ?? FALLBACK_PROMPTS, card: cardExport() }),
              )
            }
          >
            Session log (JSON)
          </button>
        </div>
        <p className="mt-1 text-xs text-muted">Saved to this phone only. No audio is included.</p>
      </div>
    </div>
  );
}
