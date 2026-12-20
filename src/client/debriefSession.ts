/** Pure client-side helpers for the debrief session (kept out of React so they're unit-testable). */
import { questionsAsked } from "@/domain/questionBudget";
import { OPENING_TEXT, type AgentTurn, type Session, type Turn, type TurnLatency } from "@/domain/session";
import { emptyCard } from "@/domain/visitCard";

export function createSession(id: string, startedAt: Date): Session {
  return {
    id,
    startedAt: startedAt.toISOString(),
    phase: "opening",
    language: "en",
    turns: [{ role: "agent", kind: "opening", text: OPENING_TEXT, targetField: null }],
    card: emptyCard(),
    flags: {},
  };
}

/** Merge timings into the most recent turn (the agent's reply, once it has started speaking). */
export function withLastTurnLatency(session: Session, latency: TurnLatency): Session {
  const turns = [...session.turns];
  const last = turns[turns.length - 1];
  if (!last) return session;
  turns[turns.length - 1] = { ...last, latency: { ...last.latency, ...latency } } as Turn;
  return { ...session, turns };
}

export function lastAgentTurn(session: Session): AgentTurn | null {
  for (let i = session.turns.length - 1; i >= 0; i--) {
    const t = session.turns[i];
    if (t?.role === "agent") return t;
  }
  return null;
}

export function lastRepText(session: Session): string | null {
  for (let i = session.turns.length - 1; i >= 0; i--) {
    const t = session.turns[i];
    if (t?.role === "rep") return t.text;
  }
  return null;
}

export function progressLabel(session: Session, max: number): string {
  if (session.phase === "opening") return "Your account";
  if (session.phase === "readback") return "Check the summary";
  if (session.phase === "final") return "Done";
  return `Question ${Math.min(questionsAsked(session), max)} of ${max}`;
}

/** Latency rows for the session log: one per rep answer and the reply it produced. */
export interface LatencyRow {
  turn: number;
  recordMs?: number;
  endOfSpeech?: string;
  uploadAndSttMs?: number;
  sttMs?: number;
  llmMs?: number;
  ttsStartMs?: number;
  totalMs?: number;
}

export function latencyRows(session: Session): LatencyRow[] {
  const rows: LatencyRow[] = [];
  session.turns.forEach((t, i) => {
    if (t.role !== "rep") return;
    const reply = session.turns[i + 1];
    rows.push({ turn: rows.length + 1, ...t.latency, ...(reply?.role === "agent" ? reply.latency : {}) });
  });
  return rows;
}
