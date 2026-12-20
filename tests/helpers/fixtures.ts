import type { InterviewerOutput } from "@/application/debrief/agentOutput";
import type { LanguageModelProvider, StructuredCompletionRequest } from "@/application/ports";
import { OPENING_TEXT, type Session } from "@/domain/session";
import { emptyCard, type CardField, type WorkingCard } from "@/domain/visitCard";

export function newSession(overrides: Partial<Session> = {}): Session {
  return {
    id: "test-session",
    startedAt: "2026-12-20T10:00:00.000Z",
    phase: "opening",
    language: "en",
    turns: [{ role: "agent", kind: "opening", text: OPENING_TEXT, targetField: null }],
    card: emptyCard(),
    flags: {},
    ...overrides,
  };
}

export function ask(targetField: CardField, text = "What exactly did they say?", card: WorkingCard = emptyCard()): InterviewerOutput {
  return { card, language: "en", acknowledgement: "Thanks, that's helpful.", decision: "ask", question: { text, targetField }, readback: null };
}

export function readback(text = "She said the premium feels high. Who decides is still unknown. Anything I got wrong?", card: WorkingCard = emptyCard()): InterviewerOutput {
  return { card, language: "en", acknowledgement: "Got it.", decision: "readback", question: null, readback: text };
}

/** Fake LLM that returns scripted outputs (or throws) in order and records requests. */
export function scriptedLLM(outputs: Array<unknown | Error>) {
  const queue = [...outputs];
  const requests: StructuredCompletionRequest[] = [];
  const llm: LanguageModelProvider = {
    async completeStructured(request) {
      requests.push(request);
      const next = queue.length ? queue.shift() : outputs[outputs.length - 1];
      if (next instanceof Error) throw next;
      return { data: structuredClone(next), latencyMs: 100, model: "fake" };
    },
  };
  return { llm, requests };
}

/** The spec's example card (Problem Statement p.3), which shows 2/5. */
export function specExampleCard(): WorkingCard {
  const c = emptyCard();
  c.context = { customerRef: "Prospect", product: "insurance policy", setting: "home visit" };
  c.interest = {
    label: "EVIDENCE",
    quote: "The premium feels high. I'll discuss it with my spouse and get back to you.",
    signal: "neutral_or_hedge",
    sourceQuote: "The premium feels high. I'll discuss it with my spouse and get back to you.",
  };
  c.nextStep = { label: "IMPRESSION", action: "call", date: "Friday", dateProposedBy: "rep", sourceQuote: null };
  c.decisionMakers = { label: "EVIDENCE", people: ["customer", "spouse"], othersUnknown: false, sourceQuote: "I'll discuss it with my spouse" };
  c.objection = { label: "EVIDENCE", text: "price compared with an existing policy", sourceQuote: "it costs more than my existing policy" };
  c.repPromise = { label: "EVIDENCE", text: "send a comparison sheet", sourceQuote: "I promised to send a comparison sheet" };
  return c;
}
