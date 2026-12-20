import { describe, expect, it } from "vitest";
import { enforceGrounding, isGrounded, normaliseForMatch } from "@/domain/grounding";
import { emptyCard } from "@/domain/visitCard";

const transcript = `Meeting was good, they're very interested. She said, "The premium feels high, I'll discuss it with my husband."
Unhone bola ki premium thoda zyada lag raha hai. उन्होंने कहा कि हम शुक्रवार को बात करेंगे।`;

describe("normaliseForMatch", () => {
  it("drops punctuation and case, keeps Devanagari", () => {
    expect(normaliseForMatch('She said, "The PREMIUM feels high!"')).toBe("she said the premium feels high");
    expect(normaliseForMatch("उन्होंने कहा, शुक्रवार!")).toBe("उन्होंने कहा शुक्रवार");
  });
});

describe("isGrounded", () => {
  it("accepts verbatim quotes ignoring punctuation and case", () => {
    expect(isGrounded("the premium feels high, I'll discuss it with my husband", transcript)).toBe(true);
    expect(isGrounded("premium thoda zyada lag raha hai", transcript)).toBe(true);
    expect(isGrounded("हम शुक्रवार को बात करेंगे", transcript)).toBe(true);
  });

  it("tolerates a dropped filler word but not invented content", () => {
    expect(isGrounded("premium zyada lag raha hai", transcript)).toBe(true); // "thoda" dropped
    expect(isGrounded("she agreed to sign on Friday", transcript)).toBe(false);
    expect(isGrounded("the premium is acceptable", transcript)).toBe(false);
  });

  it("rejects empty, one-word and missing quotes", () => {
    expect(isGrounded(null, transcript)).toBe(false);
    expect(isGrounded("", transcript)).toBe(false);
    expect(isGrounded("premium", transcript)).toBe(false);
  });

  it("matches whole words only", () => {
    expect(isGrounded("remium feels", transcript)).toBe(false);
  });
});

describe("enforceGrounding", () => {
  it("downgrades ungrounded EVIDENCE to UNKNOWN, clears values and flags it", () => {
    const card = emptyCard();
    card.objection = { label: "EVIDENCE", text: "price vs existing policy", sourceQuote: "it costs more than my LIC policy" };
    card.interest = { label: "EVIDENCE", quote: "The premium feels high", signal: "neutral_or_hedge", sourceQuote: "The premium feels high, I'll discuss it with my husband" };
    const { card: out, flags } = enforceGrounding(card, transcript);
    expect(out.objection).toEqual({ label: "UNKNOWN", text: null, sourceQuote: null });
    expect(flags.objection).toEqual(["ungrounded"]);
    expect(out.interest.label).toBe("EVIDENCE");
    expect(flags.interest).toBeUndefined();
  });

  it("clears placeholder values on UNKNOWN fields and keeps IMPRESSIONs", () => {
    const card = emptyCard();
    card.repPromise = { label: "UNKNOWN", text: "N/A", sourceQuote: null };
    card.nextStep = { label: "IMPRESSION", action: "will close next week", date: null, dateProposedBy: null, sourceQuote: null };
    const { card: out } = enforceGrounding(card, transcript);
    expect(out.repPromise.text).toBeNull();
    expect(out.nextStep.action).toBe("will close next week");
  });

  it("does not mutate its input", () => {
    const card = emptyCard();
    card.objection = { label: "EVIDENCE", text: "x", sourceQuote: "made up words here" };
    enforceGrounding(card, transcript);
    expect(card.objection.label).toBe("EVIDENCE");
  });
});
