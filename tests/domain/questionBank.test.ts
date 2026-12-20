import { describe, expect, it } from "vitest";
import { fallbackQuestion } from "@/domain/questionBank";
import { emptyCard } from "@/domain/visitCard";
import { newSession } from "../helpers/fixtures";

describe("fallbackQuestion", () => {
  it("picks the most important field that is not Evidence and not asked", () => {
    const s = newSession();
    expect(fallbackQuestion(s, "en")).toEqual({ field: "nextStep", text: "What's the next step, and did they suggest the date, or did you?" });
    s.turns.push({ role: "rep", text: "x" }, { role: "agent", kind: "question", text: "Q?", targetField: "nextStep" });
    s.card.decisionMakers = { label: "EVIDENCE", people: ["Ravi"], othersUnknown: false, sourceQuote: "he said only he decides" };
    expect(fallbackQuestion(s, "hinglish")).toEqual({ field: "interest", text: "Unhone exactly kya bola, unke words mein?" });
  });

  it("returns null when nothing is left to ask", () => {
    const s = newSession();
    const card = emptyCard();
    for (const f of ["nextStep", "decisionMakers", "interest", "objection", "customerActions", "repPromise"] as const) {
      s.turns.push({ role: "rep", text: "x" }, { role: "agent", kind: "question", text: "Q?", targetField: f });
    }
    expect(fallbackQuestion({ ...s, card }, "hi")).toBeNull();
  });

  it("has a Devanagari question for Hindi", () => {
    expect(fallbackQuestion(newSession(), "hi")?.text).toMatch(/[\u0900-\u097F]/);
  });
});
