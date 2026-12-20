/**
 * Reality score (spec: "0–5, computed by code, not the LLM"). Pure function: the LLM only extracts
 * facts onto the card; these rules alone decide each point. Rules: docs/SCORING_RULES.md.
 */
import type { CardField, CardFlags, WorkingCard } from "./visitCard";

export type CriterionId = 1 | 2 | 3 | 4 | 5;

export interface CriterionResult {
  id: CriterionId;
  label: string;
  met: boolean;
  /** Plain-English explanation written by code, shown on the card. */
  reason: string;
  supportingQuote: string | null;
}

export interface RealityScore {
  total: 0 | 1 | 2 | 3 | 4 | 5;
  criteria: CriterionResult[];
}

export const CRITERION_LABELS: Record<CriterionId, string> = {
  1: "Interest in the customer's own words",
  2: "A date the customer proposed or agreed to",
  3: "Every decision maker identified",
  4: "Main objection known",
  5: "A concrete action by the customer",
};

/** EVIDENCE that survived the grounding check. Impressions and Unknowns never score. */
function qualifies(card: WorkingCard, flags: CardFlags, field: CardField): boolean {
  return card[field].label === "EVIDENCE" && !flags[field]?.includes("ungrounded");
}

function notEvidence(card: WorkingCard, flags: CardFlags, field: CardField, what: string): string {
  if (flags[field]?.includes("ungrounded")) return `Not met: the quote for ${what} wasn't found in what you said.`;
  return card[field].label === "IMPRESSION"
    ? `Not met: ${what} is your read, not something the customer said or did.`
    : `Not met: ${what} is unknown.`;
}

function interest(card: WorkingCard, flags: CardFlags): CriterionResult {
  const base = { id: 1 as const, label: CRITERION_LABELS[1], supportingQuote: card.interest.sourceQuote };
  if (!qualifies(card, flags, "interest") || !card.interest.quote) {
    return { ...base, met: false, reason: notEvidence(card, flags, "interest", "their interest") };
  }
  if (card.interest.signal !== "positive") {
    const kind = card.interest.signal === "negative" ? "express reluctance" : "are non-committal";
    return { ...base, met: false, reason: `Not met: their words ("${card.interest.quote}") ${kind}, not interest.` };
  }
  return { ...base, met: true, reason: `Met: they said "${card.interest.quote}".` };
}

function date(card: WorkingCard, flags: CardFlags): CriterionResult {
  const n = card.nextStep;
  const base = { id: 2 as const, label: CRITERION_LABELS[2], supportingQuote: n.sourceQuote };
  if (!qualifies(card, flags, "nextStep")) return { ...base, met: false, reason: notEvidence(card, flags, "nextStep", "the next step") };
  if (!n.date) return { ...base, met: false, reason: "Not met: no specific date was set." };
  if (n.dateProposedBy === "rep") {
    return { ...base, met: false, reason: `Not met: you proposed ${n.date}; the customer's agreement wasn't reported.` };
  }
  if (n.dateProposedBy === null) return { ...base, met: false, reason: `Not met: it's unclear who proposed ${n.date}.` };
  const who = n.dateProposedBy === "customer" ? "the customer proposed" : "the customer agreed to";
  return { ...base, met: true, reason: `Met: ${who} ${n.date}.` };
}

function decisionMakers(card: WorkingCard, flags: CardFlags): CriterionResult {
  const d = card.decisionMakers;
  const base = { id: 3 as const, label: CRITERION_LABELS[3], supportingQuote: d.sourceQuote };
  if (!qualifies(card, flags, "decisionMakers") || d.people.length === 0) {
    return { ...base, met: false, reason: notEvidence(card, flags, "decisionMakers", "who decides") };
  }
  if (d.othersUnknown) return { ...base, met: false, reason: `Not met: ${d.people.join(", ")} named, but it's unknown whether anyone else decides.` };
  return { ...base, met: true, reason: `Met: ${d.people.join(", ")}.` };
}

function objection(card: WorkingCard, flags: CardFlags): CriterionResult {
  const o = card.objection;
  const base = { id: 4 as const, label: CRITERION_LABELS[4], supportingQuote: o.sourceQuote };
  if (!qualifies(card, flags, "objection") || !o.text) return { ...base, met: false, reason: notEvidence(card, flags, "objection", "their main objection") };
  return { ...base, met: true, reason: `Met: ${o.text}.` };
}

function customerAction(card: WorkingCard, flags: CardFlags): CriterionResult {
  const a = card.customerActions;
  const base = { id: 5 as const, label: CRITERION_LABELS[5], supportingQuote: a.sourceQuote };
  if (!qualifies(card, flags, "customerActions") || a.actions.length === 0) {
    return { ...base, met: false, reason: notEvidence(card, flags, "customerActions", "a concrete customer action") };
  }
  return { ...base, met: true, reason: `Met: ${a.actions.join("; ")}.` };
}

export function scoreCard(card: WorkingCard, flags: CardFlags = {}): RealityScore {
  const criteria = [interest(card, flags), date(card, flags), decisionMakers(card, flags), objection(card, flags), customerAction(card, flags)];
  const total = criteria.filter((c) => c.met).length as RealityScore["total"];
  return { total, criteria };
}
