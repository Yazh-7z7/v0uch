import { describe, expect, it } from "vitest";
import { applyContextEdit, applyFieldEdit, draftFromCard, splitList, type FieldDraft } from "@/domain/cardEdits";
import { nextBestAction } from "@/domain/nextBestAction";
import { scoreCard } from "@/domain/scoring";
import { emptyCard, type WorkingCard } from "@/domain/visitCard";
import { specExampleCard } from "../helpers/fixtures";

const edit = (card: WorkingCard, draft: FieldDraft, flags = {}) => applyFieldEdit(card, flags, draft);

describe("applyFieldEdit", () => {
  it("the rep corrects who proposed the date → score and NBA recompute", () => {
    const card = specExampleCard();
    expect(scoreCard(card).total).toBe(2);
    const r = edit(card, { ...(draftFromCard(card, "nextStep") as Extract<FieldDraft, { field: "nextStep" }>), label: "EVIDENCE", dateProposedBy: "agreed" });
    expect(r.changed).toBe(true);
    expect(r.flags.nextStep).toEqual(["editedByRep"]);
    expect(r.card.nextStep.sourceQuote).toBeNull(); // old quote no longer supports the new value
    const score = scoreCard(r.card, r.flags);
    expect(score.total).toBe(3);
    expect(nextBestAction(r.card, score).text).toBe("Send a comparison sheet today; ask what specifically appeals to them about insurance policy.");
  });

  it("emptying a value makes the field Unknown with no leftovers", () => {
    const card = specExampleCard();
    const r = edit(card, { field: "objection", label: "EVIDENCE", text: "   " });
    expect(r.card.objection).toEqual({ label: "UNKNOWN", text: null, sourceQuote: null });
    expect(scoreCard(r.card, r.flags).total).toBe(1);
  });

  it("choosing Unknown clears the values even if text remains", () => {
    const r = edit(specExampleCard(), { field: "decisionMakers", label: "UNKNOWN", people: "customer, spouse", othersUnknown: false });
    expect(r.card.decisionMakers).toEqual({ label: "UNKNOWN", people: [], othersUnknown: true, sourceQuote: null });
  });

  it("changing only the label keeps the transcript quote", () => {
    const card = specExampleCard();
    const r = edit(card, { ...(draftFromCard(card, "objection") as Extract<FieldDraft, { field: "objection" | "repPromise" }>), label: "IMPRESSION" });
    expect(r.card.objection.sourceQuote).toBe(card.objection.sourceQuote);
    expect(r.card.objection.label).toBe("IMPRESSION");
  });

  it("saving without changes is a no-op (no flag)", () => {
    const card = specExampleCard();
    const r = edit(card, draftFromCard(card, "repPromise"));
    expect(r.changed).toBe(false);
    expect(r.flags).toEqual({});
    expect(r.card).toBe(card);
  });

  it("a rep edit replaces the 'ungrounded' flag with 'editedByRep' (the rep now vouches for it)", () => {
    const card = emptyCard();
    const r = edit(card, { field: "customerActions", label: "EVIDENCE", actions: "asked for a quote\nshared last year's policy" }, { customerActions: ["ungrounded"] });
    expect(r.card.customerActions.actions).toEqual(["asked for a quote", "shared last year's policy"]);
    expect(r.flags.customerActions).toEqual(["editedByRep"]);
    expect(scoreCard(r.card, r.flags).criteria[4]?.met).toBe(true);
  });

  it("interest: signal is dropped when the quote is emptied; a hedge stays a non-point", () => {
    const card = specExampleCard();
    expect(edit(card, { field: "interest", label: "EVIDENCE", quote: "", signal: "positive" }).card.interest).toEqual({ label: "UNKNOWN", quote: null, signal: null, sourceQuote: null });
    const hedge = edit(card, { field: "interest", label: "EVIDENCE", quote: "We'll see", signal: "neutral_or_hedge" });
    expect(scoreCard(hedge.card, hedge.flags).criteria[0]?.met).toBe(false);
  });

  it("nextStep: no date means no proposer", () => {
    const r = edit(emptyCard(), { field: "nextStep", label: "IMPRESSION", action: "call back", date: " ", dateProposedBy: "customer" });
    expect(r.card.nextStep).toMatchObject({ action: "call back", date: null, dateProposedBy: null, label: "IMPRESSION" });
  });

  it("trims and collapses whitespace, caps length", () => {
    const r = edit(emptyCard(), { field: "repPromise", label: "EVIDENCE", text: "  send   the sheet  " });
    expect(r.card.repPromise.text).toBe("send the sheet");
    const long = edit(emptyCard(), { field: "repPromise", label: "EVIDENCE", text: "x".repeat(700) });
    expect(long.card.repPromise.text?.length).toBe(600);
  });
});

describe("helpers", () => {
  it("splitList accepts commas, semicolons and new lines", () => {
    expect(splitList("Priya, her husband; the MD\n\n , ")).toEqual(["Priya", "her husband", "the MD"]);
  });
  it("draftFromCard round-trips every field without changes", () => {
    const card = specExampleCard();
    for (const f of ["interest", "nextStep", "decisionMakers", "objection", "repPromise", "customerActions"] as const) {
      expect(applyFieldEdit(card, {}, draftFromCard(card, f)).changed).toBe(false);
    }
  });
  it("applyContextEdit stores trimmed values or null", () => {
    expect(applyContextEdit(emptyCard(), { customerRef: " Ravi ", product: "", setting: "clinic" }).context).toEqual({ customerRef: "Ravi", product: null, setting: "clinic" });
  });
});
