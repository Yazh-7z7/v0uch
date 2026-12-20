/**
 * One debrief turn: the rep spoke, decide what v0uch says next.
 * Hard rules enforced here in code (not just in the prompt):
 *  - at most MAX questions, counted from the turns themselves;
 *  - exactly one question per turn; never re-ask a field; never ask about established EVIDENCE
 *    (a redundant model question is replaced by a fixed question for the next weak field, if any);
 *  - "interest" EVIDENCE must report the customer's words (domain/customerWords);
 *  - no turn after FINAL;
 *  - EVIDENCE must be grounded in the rep's words (domain/grounding);
 *  - malformed model output twice → read-back from a code template instead of failing.
 */
import type { z } from "zod";
import { enforceCustomerWords } from "@/domain/customerWords";
import { enforceGrounding } from "@/domain/grounding";
import { fallbackQuestion } from "@/domain/questionBank";
import { MAX_QUESTIONS, canAskAnotherQuestion } from "@/domain/questionBudget";
import { templateReadback } from "@/domain/readbackTemplate";
import { askedFields, repTranscript, type AgentTurn, type Session, type TurnLatency } from "@/domain/session";
import { ProviderError } from "../errors";
import { toStrictJsonSchema } from "../jsonSchema";
import type { LanguageModelProvider } from "../ports";
import { correctionOutputSchema, interviewerOutputSchema, type InterviewerOutput } from "./agentOutput";
import { buildMessages, type PromptMode } from "./prompting";

export class SessionFinalizedError extends Error {
  constructor() {
    super("This debrief is already finished. Start a new one.");
    this.name = "SessionFinalizedError";
  }
}

/** Why code overrode the model this turn: "replaced" = redundant question swapped for a fixed one. */
export type TurnFallback = "budget" | "redundant" | "replaced" | "malformed" | null;

export interface TurnResult {
  session: Session;
  agentTurn: AgentTurn;
  llmMs: number;
  fallback: TurnFallback;
}

const DEFAULT_CLOSING: Record<Session["language"], string> = {
  en: "Thanks, your visit card is ready.",
  hi: "धन्यवाद, आपका visit card तैयार है।",
  hinglish: "Thanks, aapka visit card ready hai.",
};

const INTERVIEWER_JSON_SCHEMA = { name: "vouch_interviewer_turn", schema: toStrictJsonSchema(interviewerOutputSchema) };
const CORRECTION_JSON_SCHEMA = { name: "vouch_correction_turn", schema: toStrictJsonSchema(correctionOutputSchema) };

/** Spec: one question per turn. Drop any question-sentences from the acknowledgement. */
export function composeQuestion(acknowledgement: string, question: string): string {
  const ack = acknowledgement
    .split(/(?<=[.!?।])\s+/)
    .filter((s) => s.trim() && !/[?？]\s*$/.test(s.trim()))
    .join(" ")
    .trim();
  const q = question.trim();
  return ack ? `${ack} ${q}` : q;
}

export class DebriefService {
  constructor(
    private readonly llm: LanguageModelProvider,
    private readonly maxQuestions: number = MAX_QUESTIONS,
  ) {}

  async nextTurn(input: Session, repText: string, repLatency?: TurnLatency): Promise<TurnResult> {
    if (input.phase === "final") throw new SessionFinalizedError();
    const session: Session = structuredClone(input);
    session.turns.push({ role: "rep", text: repText.trim(), ...(repLatency ? { latency: repLatency } : {}) });

    return session.phase === "readback" ? this.correctionTurn(session) : this.interviewTurn(session);
  }

  private async interviewTurn(session: Session): Promise<TurnResult> {
    const max = Math.min(this.maxQuestions, MAX_QUESTIONS);
    const call = await this.callStructured(session, "interview", interviewerOutputSchema, INTERVIEWER_JSON_SCHEMA);

    if (!call.data) return this.finishWithReadback(session, call.llmMs, "malformed", null);
    const out: InterviewerOutput = call.data;
    this.applyCard(session, out.card);
    session.language = out.language;

    const question = out.decision === "ask" ? out.question : null;
    if (question && question.text.trim()) {
      const target = question.targetField;
      const redundant = askedFields(session).includes(target) || session.card[target].label === "EVIDENCE";
      if (!canAskAnotherQuestion(session, max)) return this.finishWithReadback(session, call.llmMs, "budget", out.readback);
      if (redundant) {
        const replacement = fallbackQuestion(session, session.language);
        if (!replacement) return this.finishWithReadback(session, call.llmMs, "redundant", out.readback);
        return this.ask(session, composeQuestion(out.acknowledgement, replacement.text), replacement.field, call.llmMs, "replaced");
      }
      return this.ask(session, composeQuestion(out.acknowledgement, question.text), target, call.llmMs, null);
    }
    return this.finishWithReadback(session, call.llmMs, null, out.readback);
  }

  private ask(session: Session, text: string, targetField: AgentTurn["targetField"], llmMs: number, fallback: TurnFallback): TurnResult {
    const agentTurn: AgentTurn = { role: "agent", kind: "question", text, targetField };
    session.turns.push(agentTurn);
    session.phase = "questioning";
    return { session, agentTurn, llmMs, fallback };
  }

  private finishWithReadback(session: Session, llmMs: number, fallback: TurnFallback, modelReadback: string | null): TurnResult {
    // A model read-back is only trusted when the model itself chose to read back.
    const text = fallback === null && modelReadback?.trim() ? modelReadback.trim() : templateReadback(session.card, session.language);
    const agentTurn: AgentTurn = { role: "agent", kind: "readback", text, targetField: null };
    session.turns.push(agentTurn);
    session.phase = "readback";
    return { session, agentTurn, llmMs, fallback };
  }

  private async correctionTurn(session: Session): Promise<TurnResult> {
    const call = await this.callStructured(session, "correction", correctionOutputSchema, CORRECTION_JSON_SCHEMA);
    let closing = DEFAULT_CLOSING[session.language];
    if (call.data) {
      this.applyCard(session, call.data.card);
      session.language = call.data.language;
      closing = call.data.closing.replace(/[^.!।]*\?\s*$/, "").trim() || DEFAULT_CLOSING[session.language];
    }
    const agentTurn: AgentTurn = { role: "agent", kind: "closing", text: closing, targetField: null };
    session.turns.push(agentTurn);
    session.phase = "final";
    return { session, agentTurn, llmMs: call.llmMs, fallback: call.data ? null : "malformed" };
  }

  private applyCard(session: Session, card: Session["card"]): void {
    const grounded = enforceGrounding(card, repTranscript(session), session.flags);
    const checked = enforceCustomerWords(grounded.card, grounded.flags);
    session.card = checked.card;
    session.flags = checked.flags;
  }

  /** Call the model; validate with Zod; one extra attempt on invalid output. Returns data=null if still invalid. */
  private async callStructured<T>(
    session: Session,
    mode: PromptMode,
    schema: z.ZodType<T>,
    jsonSchema: { name: string; schema: Record<string, unknown> },
  ): Promise<{ data: T | null; llmMs: number }> {
    const messages = buildMessages(session, mode, Math.min(this.maxQuestions, MAX_QUESTIONS));
    let llmMs = 0;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = await this.llm.completeStructured({ messages, jsonSchema });
        llmMs += result.latencyMs;
        const parsed = schema.safeParse(result.data);
        if (parsed.success) return { data: parsed.data, llmMs };
      } catch (error) {
        // Unreadable output is retried; availability/auth problems surface to the caller (rep can retry).
        if (!(error instanceof ProviderError && error.kind === "bad-response")) throw error;
      }
    }
    return { data: null, llmMs };
  }
}
