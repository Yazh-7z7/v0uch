import { describe, expect, it } from "vitest";
import { templateReadback } from "@/domain/readbackTemplate";
import { emptyCard } from "@/domain/visitCard";

describe("templateReadback", () => {
  it("is two sentences plus the correction question, mentioning only card content", () => {
    const card = emptyCard();
    card.objection = { label: "EVIDENCE", text: "price compared with an existing policy", sourceQuote: "x y" };
    const text = templateReadback(card, "en");
    expect(text).toContain("price compared with an existing policy");
    expect(text).toContain("Still your read or unknown");
    expect(text.endsWith("Anything I got wrong?")).toBe(true);
    expect(text.split(/(?<=[.?])\s/).length).toBe(3);
  });

  it("handles an empty card without inventing anything", () => {
    expect(templateReadback(emptyCard(), "en")).toMatch(/didn't capture any specific words/);
  });

  it("uses Hinglish for hi/hinglish", () => {
    expect(templateReadback(emptyCard(), "hinglish")).toMatch(/Kuch galat hai\?$/);
  });
});
