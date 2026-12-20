import { describe, expect, it } from "vitest";
import { enforceCustomerWords, reportsCustomerWords } from "@/domain/customerWords";
import { scoreCard } from "@/domain/scoring";
import { emptyCard } from "@/domain/visitCard";

describe("reportsCustomerWords", () => {
  it.each([
    "She said this is exactly what we need",
    "he asked when he can start",
    "Unhone bola ki plan accha hai",
    "unhone kaha premium theek hai",
    "उन्होंने कहा कि प्लान अच्छा है",
    'her words were "let\'s do it"',
    "He told me to send the form",
  ])("accepts reported speech or action: %s", (t) => expect(reportsCustomerWords(t)).toBe(true));

  it.each(["she loved the plan", "very keen, as good as closed", "it went really well", "they are happy with it", null])(
    "rejects the rep's summary: %s",
    (t) => expect(reportsCustomerWords(t)).toBe(false),
  );

  it("matches whole words only", () => {
    expect(reportsCustomerWords("lots of essays, tasked with sayings")).toBe(false);
  });
});

describe("enforceCustomerWords", () => {
  it("downgrades unreported interest to IMPRESSION so it can't score", () => {
    const c = emptyCard();
    c.interest = { label: "EVIDENCE", quote: "she loved the plan", signal: "positive", sourceQuote: "she loved the plan" };
    const r = enforceCustomerWords(c, {});
    expect(r.card.interest.label).toBe("IMPRESSION");
    expect(r.card.interest.quote).toBe("she loved the plan");
    expect(r.flags.interest).toEqual(["notCustomerWords"]);
    expect(scoreCard(r.card, r.flags).criteria[0]?.met).toBe(false);
  });

  it("keeps reported interest as EVIDENCE and leaves other fields alone", () => {
    const c = emptyCard();
    c.interest = { label: "EVIDENCE", quote: "this is exactly what we need", signal: "positive", sourceQuote: "She said this is exactly what we need" };
    c.objection = { label: "EVIDENCE", text: "price", sourceQuote: "premium feels high" };
    const r = enforceCustomerWords(c, {});
    expect(r.card).toBe(c);
    expect(scoreCard(r.card, r.flags).criteria[0]?.met).toBe(true);
  });

  it("does not duplicate the flag", () => {
    const c = emptyCard();
    c.interest = { label: "EVIDENCE", quote: "keen", signal: "positive", sourceQuote: "very keen" };
    expect(enforceCustomerWords(c, { interest: ["notCustomerWords"] }).flags.interest).toEqual(["notCustomerWords"]);
  });
});
