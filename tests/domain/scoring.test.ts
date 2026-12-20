import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { scoreCard, type CriterionId } from "@/domain/scoring";
import { emptyCard, type WorkingCard } from "@/domain/visitCard";
import { specExampleCard } from "../helpers/fixtures";

/** A card where each criterion i is satisfied iff bit (i-1) of mask is set; otherwise a near miss. */
function cardForMask(mask: number): WorkingCard {
  const on = (id: CriterionId) => (mask & (1 << (id - 1))) !== 0;
  const c = emptyCard();
  c.interest = on(1)
    ? { label: "EVIDENCE", quote: "I really like this plan", signal: "positive", sourceQuote: "she said I really like this plan" }
    : { label: "EVIDENCE", quote: "we'll see", signal: "neutral_or_hedge", sourceQuote: "she said we'll see" };
  c.nextStep = on(2)
    ? { label: "EVIDENCE", action: "call", date: "Friday", dateProposedBy: "customer", sourceQuote: "she said call me Friday" }
    : { label: "EVIDENCE", action: "call", date: "Friday", dateProposedBy: "rep", sourceQuote: "I said I'd call Friday" };
  c.decisionMakers = on(3)
    ? { label: "EVIDENCE", people: ["Priya", "her husband"], othersUnknown: false, sourceQuote: "only she and her husband decide" }
    : { label: "EVIDENCE", people: ["Priya"], othersUnknown: true, sourceQuote: "Priya will decide" };
  c.objection = on(4)
    ? { label: "EVIDENCE", text: "premium too high", sourceQuote: "she said the premium is too high" }
    : { label: "IMPRESSION", text: "probably price", sourceQuote: null };
  c.customerActions = on(5)
    ? { label: "EVIDENCE", actions: ["asked for a written quote"], sourceQuote: "she asked for a written quote" }
    : { label: "UNKNOWN", actions: [], sourceQuote: null };
  return c;
}

describe("scoreCard: all 32 combinations", () => {
  for (let mask = 0; mask < 32; mask++) {
    it(`mask ${mask.toString(2).padStart(5, "0")}`, () => {
      const score = scoreCard(cardForMask(mask));
      const expected = [1, 2, 3, 4, 5].map((id) => (mask & (1 << (id - 1))) !== 0);
      expect(score.criteria.map((c) => c.met)).toEqual(expected);
      expect(score.total).toBe(expected.filter(Boolean).length);
      for (const c of score.criteria) expect(c.reason.startsWith(c.met ? "Met:" : "Not met:")).toBe(true);
    });
  }
});

describe("golden: the spec's example card", () => {
  it("scores exactly 2/5 (decision makers + objection)", () => {
    const score = scoreCard(specExampleCard());
    expect(score.total).toBe(2);
    expect(score.criteria.filter((c) => c.met).map((c) => c.id)).toEqual([3, 4]);
    expect(score.criteria[0]?.reason).toMatch(/non-committal/);
    expect(score.criteria[1]?.reason).toMatch(/your read/);
  });
});

describe("scoreCard: rules", () => {
  it("never scores IMPRESSION or UNKNOWN, however enthusiastic", () => {
    const c = emptyCard();
    c.interest = { label: "IMPRESSION", quote: "very interested, as good as closed", signal: "positive", sourceQuote: null };
    expect(scoreCard(c).total).toBe(0);
  });

  it("does not score an ungrounded field even if still labelled EVIDENCE", () => {
    const c = cardForMask(0b10000);
    const score = scoreCard(c, { customerActions: ["ungrounded"] });
    expect(score.total).toBe(0);
    expect(score.criteria[4]?.reason).toMatch(/wasn't found/);
  });

  it("an agreed date counts; an unclear proposer or missing date doesn't", () => {
    const c = emptyCard();
    c.nextStep = { label: "EVIDENCE", action: "call", date: "Friday", dateProposedBy: "agreed", sourceQuote: "she said Friday works" };
    expect(scoreCard(c).criteria[1]?.met).toBe(true);
    c.nextStep = { ...c.nextStep, dateProposedBy: null };
    expect(scoreCard(c).criteria[1]?.reason).toMatch(/unclear who proposed/);
    c.nextStep = { ...c.nextStep, dateProposedBy: "customer", date: null };
    expect(scoreCard(c).criteria[1]?.reason).toMatch(/no specific date/);
  });

  it("'I don't know who else decides' fails criterion 3 even with a name", () => {
    expect(scoreCard(cardForMask(0)).criteria[2]?.reason).toMatch(/unknown whether anyone else/);
  });

  it("negative interest is evidence but not interest", () => {
    const c = emptyCard();
    c.interest = { label: "EVIDENCE", quote: "not for us", signal: "negative", sourceQuote: "she said not for us" };
    expect(scoreCard(c).criteria[0]).toMatchObject({ met: false, reason: expect.stringMatching(/reluctance/) });
  });

  it("an empty card scores 0 with a reason for every criterion", () => {
    const score = scoreCard(emptyCard());
    expect(score.total).toBe(0);
    expect(score.criteria).toHaveLength(5);
  });
});

describe("independence from the LLM (spec: score computed by code)", () => {
  it("scoring and NBA import nothing outside the domain layer", () => {
    for (const file of ["scoring.ts", "nextBestAction.ts"]) {
      const src = fs.readFileSync(path.join(process.cwd(), "src/domain", file), "utf8");
      const imports = [...src.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
      for (const i of imports) expect(i).toMatch(/^\.\//);
    }
  });
});
