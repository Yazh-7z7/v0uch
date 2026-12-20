/** Plain-text rows for the interim card preview (the full editable card UI is T2.3). */
import type { CardField, Label, WorkingCard } from "@/domain/visitCard";

export interface SummaryRow {
  field: CardField;
  title: string;
  label: Label;
  value: string | null;
  sourceQuote: string | null;
}

const TITLES: Record<CardField, string> = {
  interest: "Interest, in their words",
  nextStep: "Next step",
  decisionMakers: "Who decides",
  objection: "Main objection",
  repPromise: "You promised",
  customerActions: "What the customer did",
};

export function summaryRows(card: WorkingCard): SummaryRow[] {
  const value = (field: CardField): string | null => {
    switch (field) {
      case "interest":
        return card.interest.quote;
      case "nextStep": {
        const n = card.nextStep;
        const parts = [n.action, n.date, n.dateProposedBy ? `(date from: ${n.dateProposedBy})` : null].filter(Boolean);
        return parts.length ? parts.join(" · ") : null;
      }
      case "decisionMakers": {
        const d = card.decisionMakers;
        if (!d.people.length) return null;
        return `${d.people.join(", ")}${d.othersUnknown ? " (others unknown)" : ""}`;
      }
      case "objection":
        return card.objection.text;
      case "repPromise":
        return card.repPromise.text;
      case "customerActions":
        return card.customerActions.actions.length ? card.customerActions.actions.join("; ") : null;
    }
  };
  return (Object.keys(TITLES) as CardField[]).map((field) => ({
    field,
    title: TITLES[field],
    label: card[field].label,
    value: value(field),
    sourceQuote: card[field].sourceQuote,
  }));
}
