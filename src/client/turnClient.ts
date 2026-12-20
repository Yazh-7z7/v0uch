/** Browser side of /api/turn: send the rep's answer, get what v0uch says next. */
import type { Session, TurnLatency } from "@/domain/session";
import type { AgentTurn } from "@/domain/session";
import { callApi, type ApiFailure } from "./apiClient";

export interface TurnSuccess {
  ok: true;
  session: Session;
  agentTurn: AgentTurn;
  llmMs: number;
  fallback: "budget" | "redundant" | "replaced" | "malformed" | null;
  roundTripMs: number;
}

export async function requestNextTurn(
  session: Session,
  repText: string,
  repLatency: TurnLatency | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<TurnSuccess | ApiFailure> {
  const result = await callApi<Omit<TurnSuccess, "ok" | "roundTripMs">>(
    "/api/turn",
    { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ session, repText, repLatency }) },
    "v0uch couldn't think of a reply. Please try again.",
    fetchImpl,
  );
  return result;
}
