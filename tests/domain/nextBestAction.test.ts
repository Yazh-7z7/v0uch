import { describe, expect, it } from "vitest";
import { nextBestAction } from "@/domain/nextBestAction";
import { scoreCard } from "@/domain/scoring";
import { emptyCard } from "@/domain/visitCard";
import { specExampleCard } from "../helpers/fixtures";

const nba = (card = emptyCard()) => nextBestAction(card, scoreCard(card));

describe("nextBestAction", () => {
  it("matches the spec example: deliver the promise today; call with both decision makers", () => {
    expect(nba(specExampleCard())).toEqual({
      text: "Send a comparison sheet today; ask for a call with both decision makers.",
      targets: 2,
    });
  });

  it("without a promise, asks the customer to pick a time when the date is the gap", () => {
    const c = emptyCard();
    c.context.customerRef = "Ravi";
    expect(nba(c)).toEqual({ text: "Ask Ravi to pick a specific time for the next conversation.", targets: 2 });
  });

  it("follows the priority 2 → 3 → 4 → 1 → 5", () => {
    const c = emptyCard();
    c.context.product = "health cover";
    c.nextStep = { label: "EVIDENCE", action: "call", date: "Friday", dateProposedBy: "customer", sourceQuote: "x y" };
    expect(nba(c).targets).toBe(3);
    c.decisionMakers = { label: "EVIDENCE", people: ["Ravi"], othersUnknown: false, sourceQuote: "x y" };
    expect(nba(c)).toMatchObject({ targets: 4, text: "Ask what would stop them from going ahead." });
    c.objection = { label: "EVIDENCE", text: "price", sourceQuote: "x y" };
    expect(nba(c)).toMatchObject({ targets: 1, text: "Ask what specifically appeals to them about health cover." });
    c.interest = { label: "EVIDENCE", quote: "I like it", signal: "positive", sourceQuote: "x y" };
    expect(nba(c).targets).toBe(5);
    c.customerActions = { label: "EVIDENCE", actions: ["shared documents"], sourceQuote: "x y" };
    expect(nba(c)).toEqual({ text: "Confirm the agreed next step on the agreed date.", targets: null });
  });

  it("an unknown promise is never invented", () => {
    const c = emptyCard();
    c.repPromise = { label: "UNKNOWN", text: null, sourceQuote: null };
    expect(nba(c).text).not.toMatch(/today/);
  });
});
