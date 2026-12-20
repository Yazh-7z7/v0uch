/**
 * Rep corrections to the finished card (ADR-011, T2.3). Pure functions: the UI collects a draft,
 * these rules decide the resulting field, and the score is recomputed by domain/scoring.ts.
 * Rules (SCORING_RULES.md "Edge cases"):
 *  - an empty value, or the label UNKNOWN, makes the field UNKNOWN with no leftover values;
 *  - a changed field is flagged "editedByRep" (shown to the manager) and loses "ungrounded"/"notCustomerWords";
 *  - the transcript quote is dropped when the value changes (it no longer supports the new text).
 */
import { type CardField, type CardFlags, type Label, type WorkingCard, clearFieldValues, workingCardSchema } from "./visitCard";

type Signal = WorkingCard["interest"]["signal"];
type ProposedBy = WorkingCard["nextStep"]["dateProposedBy"];

export type FieldDraft =
  | { field: "interest"; label: Label; quote: string; signal: Signal }
  | { field: "nextStep"; label: Label; action: string; date: string; dateProposedBy: ProposedBy }
  | { field: "decisionMakers"; label: Label; people: string; othersUnknown: boolean }
  | { field: "objection" | "repPromise"; label: Label; text: string }
  | { field: "customerActions"; label: Label; actions: string };

export interface ContextDraft {
  customerRef: string;
  product: string;
  setting: string;
}

const clean = (s: string): string | null => {
  const t = s.trim().replace(/\s+/g, " ").slice(0, 600);
  return t ? t : null;
};
/** "Priya, her husband; the MD" or one per line → ["Priya", "her husband", "the MD"]. */
export const splitList = (s: string): string[] =>
  s
    .split(/[,;\n]+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 10);

/** The editable form of a field, pre-filled from the card. */
export function draftFromCard(card: WorkingCard, field: CardField): FieldDraft {
  switch (field) {
    case "interest":
      return { field, label: card.interest.label, quote: card.interest.quote ?? "", signal: card.interest.signal };
    case "nextStep":
      return { field, label: card.nextStep.label, action: card.nextStep.action ?? "", date: card.nextStep.date ?? "", dateProposedBy: card.nextStep.dateProposedBy };
    case "decisionMakers":
      return { field, label: card.decisionMakers.label, people: card.decisionMakers.people.join(", "), othersUnknown: card.decisionMakers.othersUnknown };
    case "objection":
    case "repPromise":
      return { field, label: card[field].label, text: card[field].text ?? "" };
    case "customerActions":
      return { field, label: card.customerActions.label, actions: card.customerActions.actions.join("\n") };
  }
}

function applyDraft(card: WorkingCard, d: FieldDraft): void {
  switch (d.field) {
    case "interest": {
      const quote = clean(d.quote);
      card.interest = { label: d.label, quote, signal: quote ? d.signal : null, sourceQuote: card.interest.quote === quote ? card.interest.sourceQuote : null };
      if (!quote) card.interest.label = "UNKNOWN";
      break;
    }
    case "nextStep": {
      const action = clean(d.action);
      const date = clean(d.date);
      const same = action === card.nextStep.action && date === card.nextStep.date && d.dateProposedBy === card.nextStep.dateProposedBy;
      card.nextStep = { label: d.label, action, date, dateProposedBy: date ? d.dateProposedBy : null, sourceQuote: same ? card.nextStep.sourceQuote : null };
      if (!action && !date) card.nextStep.label = "UNKNOWN";
      break;
    }
    case "decisionMakers": {
      const people = splitList(d.people);
      const same = people.join("|") === card.decisionMakers.people.join("|") && d.othersUnknown === card.decisionMakers.othersUnknown;
      card.decisionMakers = { label: people.length ? d.label : "UNKNOWN", people, othersUnknown: people.length ? d.othersUnknown : true, sourceQuote: same ? card.decisionMakers.sourceQuote : null };
      break;
    }
    case "objection":
    case "repPromise": {
      const text = clean(d.text);
      card[d.field] = { label: text ? d.label : "UNKNOWN", text, sourceQuote: text === card[d.field].text ? card[d.field].sourceQuote : null };
      break;
    }
    case "customerActions": {
      const actions = splitList(d.actions);
      const same = actions.join("|") === card.customerActions.actions.join("|");
      card.customerActions = { label: actions.length ? d.label : "UNKNOWN", actions, sourceQuote: same ? card.customerActions.sourceQuote : null };
      break;
    }
  }
  if (card[d.field].label === "UNKNOWN") clearFieldValues(card, d.field);
}

export interface EditResult {
  card: WorkingCard;
  flags: CardFlags;
  changed: boolean;
}

export function applyFieldEdit(card: WorkingCard, flags: CardFlags, draft: FieldDraft): EditResult {
  const next = structuredClone(card);
  applyDraft(next, draft);
  const changed = JSON.stringify(next[draft.field]) !== JSON.stringify(card[draft.field]);
  if (!changed) return { card, flags, changed: false };

  const fieldFlags = (flags[draft.field] ?? []).filter((f) => f !== "ungrounded" && f !== "notCustomerWords");
  const nextFlags: CardFlags = { ...flags, [draft.field]: fieldFlags.includes("editedByRep") ? fieldFlags : [...fieldFlags, "editedByRep"] };
  return { card: workingCardSchema.parse(next), flags: nextFlags, changed: true };
}

export function applyContextEdit(card: WorkingCard, draft: ContextDraft): WorkingCard {
  return workingCardSchema.parse({
    ...card,
    context: { customerRef: clean(draft.customerRef), product: clean(draft.product), setting: clean(draft.setting) },
  });
}
