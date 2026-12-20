import { describe, expect, it } from "vitest";
import { canAskAnotherQuestion, questionsAsked } from "@/domain/questionBudget";
import type { Turn } from "@/domain/session";

const q = (): Turn => ({ role: "agent", kind: "question", text: "Q?", targetField: "interest" });
const a = (): Turn => ({ role: "rep", text: "A" });

describe("question budget", () => {
  it("counts only agent questions", () => {
    const turns: Turn[] = [{ role: "agent", kind: "opening", text: "How did it go?", targetField: null }, a(), q(), a(), q(), a()];
    expect(questionsAsked({ turns })).toBe(2);
  });

  it("allows at most 5, even if configured higher", () => {
    const five = { turns: [q(), a(), q(), a(), q(), a(), q(), a(), q(), a()] };
    expect(canAskAnotherQuestion(five)).toBe(false);
    expect(canAskAnotherQuestion(five, 99)).toBe(false);
    expect(canAskAnotherQuestion({ turns: [q(), a()] }, 1)).toBe(false);
    expect(canAskAnotherQuestion({ turns: [q(), a()] }, 5)).toBe(true);
  });
});
