/** Hard question budget (spec: at most 5 questions, one per turn), enforced in code. */
import type { Session } from "./session";

export const MAX_QUESTIONS = 5;

/** Count questions from the turns themselves, never from a client-supplied counter. */
export function questionsAsked(session: Pick<Session, "turns">): number {
  return session.turns.filter((t) => t.role === "agent" && t.kind === "question").length;
}

export function canAskAnotherQuestion(session: Pick<Session, "turns">, max: number = MAX_QUESTIONS): boolean {
  return questionsAsked(session) < Math.min(max, MAX_QUESTIONS);
}
