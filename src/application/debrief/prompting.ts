/** Builds the bounded LLM context for one debrief turn: system prompt + this debrief only. */
import { INTERVIEWER_SYSTEM_PROMPT } from "@/prompts/interviewer.v1";
import { askedFields, type Session } from "@/domain/session";
import { questionsAsked } from "@/domain/questionBudget";
import type { ChatMessage } from "../ports";

export type PromptMode = "interview" | "correction";

function conversation(session: Session): string {
  return session.turns.map((t) => `${t.role === "agent" ? "VOUCH" : "REP"}: ${t.text}`).join("\n");
}

export function buildMessages(session: Session, mode: PromptMode, maxQuestions: number): ChatMessage[] {
  const asked = questionsAsked(session);
  const context = [
    `MODE: ${mode}`,
    `QUESTIONS_ASKED: ${asked} of ${maxQuestions}`,
    `BUDGET_EXHAUSTED: ${asked >= maxQuestions}`,
    `FIELDS_ALREADY_ASKED: ${JSON.stringify(askedFields(session))}`,
    `CURRENT_CARD: ${JSON.stringify(session.card)}`,
    "CONVERSATION:",
    conversation(session),
  ].join("\n");
  return [
    { role: "system", content: INTERVIEWER_SYSTEM_PROMPT },
    { role: "user", content: context },
  ];
}
