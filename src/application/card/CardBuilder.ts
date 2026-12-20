/**
 * Final visit card (T2.2): one extraction pass over the whole finished debrief, then code-level guards.
 *  - Only a FINAL session is built (the interview must be over).
 *  - EVIDENCE must be grounded in the rep's words, else UNKNOWN + "ungrounded"; "interest" EVIDENCE must report
 *    the customer's words, else IMPRESSION + "notCustomerWords" (same checks as the interview).
 *  - The follow-up draft must pass deterministic checks, else a code template is used.
 *  - If the model fails twice, the interview's working card is kept (already grounded) and a template draft is used.
 * The reality score and next best action are NOT produced here: domain code computes them from the card.
 */
import { followUpProblems, templateFollowUp, type FollowUp, type FollowUpProblem } from "@/domain/followUp";
import { enforceCustomerWords } from "@/domain/customerWords";
import { enforceGrounding } from "@/domain/grounding";
import { repTranscript, type Session } from "@/domain/session";
import type { CardFlags, WorkingCard } from "@/domain/visitCard";
import { CARD_BUILDER_SYSTEM_PROMPT } from "@/prompts/cardBuilder.v2";
import { ProviderError } from "../errors";
import { toStrictJsonSchema } from "../jsonSchema";
import type { LanguageModelProvider } from "../ports";
import { cardBuilderOutputSchema } from "./cardBuilderOutput";

export class SessionNotFinishedError extends Error {
  constructor() {
    super("Finish the debrief before building the card.");
    this.name = "SessionNotFinishedError";
  }
}

export interface BuiltCard {
  card: WorkingCard;
  flags: CardFlags;
  followUp: FollowUp;
  /** "builder" = from the final extraction pass; "working" = the interview's card (extraction failed). */
  cardSource: "builder" | "working";
  /** Why the model's follow-up draft was replaced, if it was. */
  followUpProblems: FollowUpProblem[];
  llmMs: number;
}

const CARD_JSON_SCHEMA = { name: "vouch_final_card", schema: toStrictJsonSchema(cardBuilderOutputSchema) };

export function buildCardMessages(session: Session) {
  const conversation = session.turns.map((t) => `${t.role === "agent" ? "VOUCH" : "REP"}: ${t.text}`).join("\n");
  return [
    { role: "system" as const, content: CARD_BUILDER_SYSTEM_PROMPT },
    {
      role: "user" as const,
      content: [`REP_LANGUAGE: ${session.language}`, `WORKING_CARD: ${JSON.stringify(session.card)}`, "CONVERSATION:", conversation].join("\n"),
    },
  ];
}

export class CardBuilder {
  constructor(private readonly llm: LanguageModelProvider) {}

  async build(session: Session): Promise<BuiltCard> {
    if (session.phase !== "final") throw new SessionNotFinishedError();
    const messages = buildCardMessages(session);
    let llmMs = 0;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = await this.llm.completeStructured({ messages, jsonSchema: CARD_JSON_SCHEMA });
        llmMs += result.latencyMs;
        const parsed = cardBuilderOutputSchema.safeParse(result.data);
        if (!parsed.success) continue;

        const g = enforceGrounding(parsed.data.card, repTranscript(session), session.flags);
        const grounded = enforceCustomerWords(g.card, g.flags);
        const problems = followUpProblems(parsed.data.followUp, grounded.card);
        const followUp: FollowUp = problems.length
          ? { text: templateFollowUp(grounded.card, parsed.data.language), language: parsed.data.language, source: "template", editedByRep: false }
          : { text: parsed.data.followUp.trim(), language: parsed.data.language, source: "model", editedByRep: false };
        return { card: grounded.card, flags: grounded.flags, followUp, cardSource: "builder", followUpProblems: problems, llmMs };
      } catch (error) {
        if (!(error instanceof ProviderError && error.kind === "bad-response")) throw error;
      }
    }

    // Model output unusable twice: keep the interview's card (grounded every turn) and write the draft in code.
    return {
      card: session.card,
      flags: session.flags,
      followUp: { text: templateFollowUp(session.card, session.language), language: session.language, source: "template", editedByRep: false },
      cardSource: "working",
      followUpProblems: [],
      llmMs,
    };
  }
}
