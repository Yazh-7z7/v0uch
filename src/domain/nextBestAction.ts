/**
 * Next best action (ADR-010): rule-based, from the score and the card. The LLM never writes it.
 * Shape follows the spec example: "Send the sheet today; ask for a call with both decision makers".
 */
import type { CriterionId, RealityScore } from "./scoring";
import type { WorkingCard } from "./visitCard";

export interface NextBestAction {
  text: string;
  /** The unmet criterion this action targets, or null when only a promise remains or all are met. */
  targets: CriterionId | null;
}

/** Order in which gaps are worth closing: a committed date first, then people, objection, interest, action. */
const PRIORITY: CriterionId[] = [2, 3, 4, 1, 5];

function gapAction(id: CriterionId, card: WorkingCard): string {
  const customer = card.context.customerRef ?? "the customer";
  const people = card.decisionMakers.people;
  switch (id) {
    case 2:
      // Several known decision makers: one call with all of them is how the date gets agreed (spec example).
      if (card.decisionMakers.label === "EVIDENCE" && people.length >= 2) {
        return `ask for a call with ${people.length === 2 ? "both" : "all"} decision makers`;
      }
      return `ask ${customer} to pick a specific time for the next conversation`;
    case 3:
      return people.length ? "ask who else is involved in the decision, and request a call with all of them" : "ask who decides, and request a call with everyone involved";
    case 4:
      return "ask what would stop them from going ahead";
    case 1:
      return card.context.product ? `ask what specifically appeals to them about ${card.context.product}` : "ask what specifically appeals to them";
    case 5:
      return "ask for one concrete step, such as sharing documents or requesting a quote";
  }
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function nextBestAction(card: WorkingCard, score: RealityScore): NextBestAction {
  const promise = card.repPromise.label !== "UNKNOWN" && card.repPromise.text ? `${card.repPromise.text.replace(/[.\s]+$/, "")} today` : null;
  const gap = PRIORITY.find((id) => !score.criteria.find((c) => c.id === id)?.met) ?? null;
  const ask = gap ? gapAction(gap, card) : null;

  if (promise && ask) return { text: `${capitalise(promise)}; ${ask}.`, targets: gap };
  if (promise) return { text: `${capitalise(promise)}; then confirm the agreed next step.`, targets: null };
  if (ask) return { text: `${capitalise(ask)}.`, targets: gap };
  return { text: "Confirm the agreed next step on the agreed date.", targets: null };
}
