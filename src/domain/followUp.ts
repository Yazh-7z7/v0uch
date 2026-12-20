/**
 * Follow-up draft to the customer (spec: WhatsApp, SMS or email; the rep sends it, nothing is automatic).
 * The LLM writes it; this code checks it and, if it fails, writes a plain one from the card instead.
 */
import { z } from "zod";
import { languageSchema, type DebriefLanguage } from "./session";
import type { WorkingCard } from "./visitCard";

export const FOLLOW_UP_MAX_CHARS = 600;

export const followUpSchema = z.object({
  text: z.string().trim().min(1).max(FOLLOW_UP_MAX_CHARS),
  language: languageSchema,
  /** "model" = written by the LLM and passed the checks; "template" = written by code. */
  source: z.enum(["model", "template"]),
  editedByRep: z.boolean(),
});
export type FollowUp = z.infer<typeof followUpSchema>;

const PLACEHOLDER = /\[[^\]]*\]|\{[^}]*\}|<[^>]+>|\bXX+\b|_{3,}/;
/** Words that assert the customer committed to something. */
const COMMITMENT = /\b(agreed|confirmed|confirm(ed)? our|as you approved|you('ve| have) decided|signed|tay hua|pakka hua)\b|तय हुआ|मंज़ूर/i;

export type FollowUpProblem = "empty" | "too-long" | "placeholder" | "claims-agreement";

/**
 * Deterministic checks on a model-written draft. "claims-agreement" fires when the draft talks about
 * an agreement but the card has no customer-backed next step (spec: never claim an agreement that didn't happen).
 */
export function followUpProblems(text: string, card: WorkingCard): FollowUpProblem[] {
  const problems: FollowUpProblem[] = [];
  const t = text.trim();
  if (!t) problems.push("empty");
  if (t.length > FOLLOW_UP_MAX_CHARS) problems.push("too-long");
  if (PLACEHOLDER.test(t)) problems.push("placeholder");
  const agreementBacked =
    card.nextStep.label === "EVIDENCE" && (card.nextStep.dateProposedBy === "customer" || card.nextStep.dateProposedBy === "agreed");
  if (COMMITMENT.test(t) && !agreementBacked) problems.push("claims-agreement");
  return problems;
}

function trimEnd(s: string): string {
  return s.trim().replace(/[.\s]+$/, "");
}

/** Plain follow-up built only from EVIDENCE and the rep's promise. Used when the model's draft fails. */
export function templateFollowUp(card: WorkingCard, language: DebriefLanguage): string {
  const name = card.context.customerRef && !/^(prospect|customer|client)$/i.test(card.context.customerRef) ? ` ${card.context.customerRef}` : "";
  const promise = card.repPromise.label !== "UNKNOWN" && card.repPromise.text ? trimEnd(card.repPromise.text) : null;
  const concern = card.objection.label === "EVIDENCE" && card.objection.text ? trimEnd(card.objection.text) : null;
  const n = card.nextStep;
  const date = n.label === "EVIDENCE" && n.date && (n.dateProposedBy === "customer" || n.dateProposedBy === "agreed") ? trimEnd(n.date) : null;

  const parts: string[] =
    language === "en"
      ? [
          `Hi${name}, thank you for your time today.`,
          promise ? `As promised, I'll ${promise.replace(/^(to|i will|i'll)\s+/i, "")}.` : null,
          concern ? `I've noted your point about ${concern}.` : null,
          date ? `Talk to you ${/^(on|at|by|next|this|tomorrow|today)\b/i.test(date) ? "" : "on "}${date}.` : "Please let me know a convenient time to talk next.",
        ].filter((p): p is string => p !== null)
      : [
          `Namaste${name}, aaj samay dene ke liye dhanyavaad.`,
          promise ? `Jaisa maine kaha, main ${promise} karunga/karungi.` : null,
          concern ? `Aapki baat (${concern}) maine note kar li hai.` : null,
          date ? `${date} ko baat karte hain.` : "Agli baar baat karne ka convenient time bata dijiye.",
        ].filter((p): p is string => p !== null);
  return parts.join(" ").slice(0, FOLLOW_UP_MAX_CHARS);
}
