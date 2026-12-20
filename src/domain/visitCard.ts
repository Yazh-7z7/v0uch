/**
 * The working visit card the interviewer builds turn by turn (VISIT_CARD_SCHEMA.md).
 * Single source of truth: the LLM's JSON Schema is generated from these Zod schemas.
 * Pure domain code: no framework or provider imports.
 */
import { z } from "zod";

export const LABELS = ["EVIDENCE", "IMPRESSION", "UNKNOWN"] as const;
export const labelSchema = z.enum(LABELS);
export type Label = z.infer<typeof labelSchema>;

/** Fields the interviewer may target with a question. */
export const CARD_FIELDS = ["interest", "nextStep", "decisionMakers", "objection", "repPromise", "customerActions"] as const;
export const cardFieldSchema = z.enum(CARD_FIELDS);
export type CardField = z.infer<typeof cardFieldSchema>;

const text = z.string().max(600);
const nullableText = text.nullable();
const quote = z.string().max(600).nullable().describe("Verbatim words copied from the rep's transcript, or null.");

export const contextSchema = z.object({
  customerRef: nullableText.describe("First name or made-up reference only."),
  product: nullableText,
  setting: nullableText.describe("e.g. home visit, branch, clinic, first meeting"),
});

export const interestSchema = z.object({
  label: labelSchema,
  quote: nullableText.describe("The customer's own words about their interest, as reported by the rep."),
  signal: z.enum(["positive", "neutral_or_hedge", "negative"]).nullable(),
  sourceQuote: quote,
});

export const nextStepSchema = z.object({
  label: labelSchema,
  action: nullableText,
  date: nullableText.describe("ISO date or the customer's phrase, e.g. 'Friday'."),
  dateProposedBy: z.enum(["customer", "rep", "agreed"]).nullable().describe("'agreed' = the rep proposed and the customer explicitly accepted."),
  sourceQuote: quote,
});

export const decisionMakersSchema = z.object({
  label: labelSchema,
  people: z.array(text).max(10),
  othersUnknown: z.boolean().describe("True if the rep doesn't know whether anyone else is involved."),
  sourceQuote: quote,
});

export const objectionSchema = z.object({ label: labelSchema, text: nullableText, sourceQuote: quote });
export const repPromiseSchema = z.object({ label: labelSchema, text: nullableText, sourceQuote: quote });
export const customerActionsSchema = z.object({ label: labelSchema, actions: z.array(text).max(10), sourceQuote: quote });

export const workingCardSchema = z.object({
  context: contextSchema,
  interest: interestSchema,
  nextStep: nextStepSchema,
  decisionMakers: decisionMakersSchema,
  objection: objectionSchema,
  repPromise: repPromiseSchema,
  customerActions: customerActionsSchema,
});
export type WorkingCard = z.infer<typeof workingCardSchema>;

/**
 * Code-added flags (never produced by the LLM):
 *  - ungrounded: an EVIDENCE quote wasn't found in the rep's words → UNKNOWN;
 *  - notCustomerWords: "interest" was labelled EVIDENCE but reports no words or action of the customer → IMPRESSION;
 *  - editedByRep: the rep corrected the field after the debrief.
 */
export const FIELD_FLAGS = ["ungrounded", "notCustomerWords", "editedByRep"] as const;
export const fieldFlagSchema = z.enum(FIELD_FLAGS);
export type FieldFlag = z.infer<typeof fieldFlagSchema>;
export type CardFlags = Partial<Record<CardField, FieldFlag[]>>;

export function emptyCard(): WorkingCard {
  return {
    context: { customerRef: null, product: null, setting: null },
    interest: { label: "UNKNOWN", quote: null, signal: null, sourceQuote: null },
    nextStep: { label: "UNKNOWN", action: null, date: null, dateProposedBy: null, sourceQuote: null },
    decisionMakers: { label: "UNKNOWN", people: [], othersUnknown: true, sourceQuote: null },
    objection: { label: "UNKNOWN", text: null, sourceQuote: null },
    repPromise: { label: "UNKNOWN", text: null, sourceQuote: null },
    customerActions: { label: "UNKNOWN", actions: [], sourceQuote: null },
  };
}

/** Clear values of a field that is UNKNOWN (no fabricated placeholders survive). */
export function clearFieldValues(card: WorkingCard, field: CardField): void {
  switch (field) {
    case "interest":
      card.interest = { ...card.interest, quote: null, signal: null, sourceQuote: null };
      break;
    case "nextStep":
      card.nextStep = { ...card.nextStep, action: null, date: null, dateProposedBy: null, sourceQuote: null };
      break;
    case "decisionMakers":
      card.decisionMakers = { ...card.decisionMakers, people: [], othersUnknown: true, sourceQuote: null };
      break;
    case "objection":
      card.objection = { ...card.objection, text: null, sourceQuote: null };
      break;
    case "repPromise":
      card.repPromise = { ...card.repPromise, text: null, sourceQuote: null };
      break;
    case "customerActions":
      card.customerActions = { ...card.customerActions, actions: [], sourceQuote: null };
      break;
  }
}
