import { describe, expect, it } from "vitest";
import { FOLLOW_UP_MAX_CHARS, followUpProblems, templateFollowUp } from "@/domain/followUp";
import { emptyCard } from "@/domain/visitCard";
import { specExampleCard } from "../helpers/fixtures";

describe("followUpProblems", () => {
  it("accepts a plain, honest draft", () => {
    expect(followUpProblems("Hi Priya, thanks for your time today. I'll send the comparison sheet this evening.", emptyCard())).toEqual([]);
  });

  it("flags placeholders, empty and over-long drafts", () => {
    expect(followUpProblems("Hi [Name], see you on {date}.", emptyCard())).toContain("placeholder");
    expect(followUpProblems("   ", emptyCard())).toContain("empty");
    expect(followUpProblems("x".repeat(FOLLOW_UP_MAX_CHARS + 1), emptyCard())).toContain("too-long");
  });

  it("rejects claiming an agreement the card doesn't back (spec: never invent an agreement)", () => {
    const text = "Hi, great that we agreed to meet on Friday.";
    expect(followUpProblems(text, specExampleCard())).toContain("claims-agreement"); // rep proposed Friday: Impression
    const c = specExampleCard();
    c.nextStep = { label: "EVIDENCE", action: "call", date: "Friday", dateProposedBy: "agreed", sourceQuote: "she said Friday works" };
    expect(followUpProblems(text, c)).toEqual([]);
    expect(followUpProblems("Aapke saath baat pakka hua.", emptyCard())).toContain("claims-agreement");
  });
});

describe("templateFollowUp", () => {
  it("uses only evidence and the promise, never the rep's impressions", () => {
    const text = templateFollowUp(specExampleCard(), "en");
    expect(text).toBe(
      "Hi, thank you for your time today. As promised, I'll send a comparison sheet. I've noted your point about price compared with an existing policy. Please let me know a convenient time to talk next.",
    );
    expect(text).not.toMatch(/Friday/); // rep-proposed date is an Impression
    expect(followUpProblems(text, specExampleCard())).toEqual([]);
  });

  it("confirms a customer-backed date and uses the first name", () => {
    const c = emptyCard();
    c.context.customerRef = "Ravi";
    c.nextStep = { label: "EVIDENCE", action: "call", date: "next Tuesday", dateProposedBy: "customer", sourceQuote: "he said call me next Tuesday" };
    expect(templateFollowUp(c, "en")).toBe("Hi Ravi, thank you for your time today. Talk to you next Tuesday.");
  });

  it("writes Hinglish for hi/hinglish and stays under the limit with an empty card", () => {
    const text = templateFollowUp(emptyCard(), "hinglish");
    expect(text).toMatch(/^Namaste, aaj samay dene ke liye dhanyavaad\./);
    expect(text.length).toBeLessThanOrEqual(FOLLOW_UP_MAX_CHARS);
  });
});
