/** Browser side of /api/card: build the final card + follow-up draft for a finished debrief. */
import type { FollowUp, FollowUpProblem } from "@/domain/followUp";
import type { Session } from "@/domain/session";
import type { CardFlags, WorkingCard } from "@/domain/visitCard";
import { callApi, type ApiFailure } from "./apiClient";

export interface BuiltCardResult {
  ok: true;
  card: WorkingCard;
  flags: CardFlags;
  followUp: FollowUp;
  cardSource: "builder" | "working";
  followUpProblems: FollowUpProblem[];
  llmMs: number;
  meta: { sttModel: string; llmModel: string; promptVersions: Record<string, string> };
  roundTripMs: number;
}

export async function requestFinalCard(session: Session, fetchImpl: typeof fetch = fetch): Promise<BuiltCardResult | ApiFailure> {
  return callApi<Omit<BuiltCardResult, "ok" | "roundTripMs">>(
    "/api/card",
    { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ session }) },
    "Couldn't build the final card. Please try again.",
    fetchImpl,
  );
}
