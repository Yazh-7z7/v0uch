/** Builds the visit-card export for the card the rep is looking at (shared by Save, history and Done). */
import type { EditableCard, FinalCardState } from "@/client/useDebrief";
import type { Session } from "@/domain/session";
import { buildVisitCardExport, type VisitCardExport } from "@/domain/visitCardExport";

export const FALLBACK_PROMPTS = { interviewer: "interviewer.v2", cardBuilder: "cardBuilder.v2" };

export function cardExportFor(session: Session, editable: EditableCard, finalCard: FinalCardState, now = new Date()): VisitCardExport {
  const meta = finalCard.status === "ready" ? finalCard.result.meta : null;
  return buildVisitCardExport({
    session,
    card: editable.card,
    flags: editable.flags,
    followUp: editable.followUp,
    cardSource: finalCard.status === "ready" ? finalCard.result.cardSource : "working",
    createdAt: now,
    cardShownAt: editable.shownAt,
    promptVersions: meta?.promptVersions ?? FALLBACK_PROMPTS,
    sttModel: meta?.sttModel ?? null,
    llmModel: meta?.llmModel ?? null,
  });
}

export const promptVersionsFor = (finalCard: FinalCardState) =>
  (finalCard.status === "ready" ? finalCard.result.meta.promptVersions : null) ?? FALLBACK_PROMPTS;
