import { describe, expect, it } from "vitest";
import { CardBuilder, SessionNotFinishedError } from "@/application/card/CardBuilder";
import { ProviderError } from "@/application/errors";
import { scoreCard } from "@/domain/scoring";
import { emptyCard } from "@/domain/visitCard";
import { newSession, scriptedLLM } from "../helpers/fixtures";

const finished = () => {
  const s = newSession({ phase: "final", language: "en" });
  s.turns.push(
    { role: "rep", text: "Met Priya at home. She said the premium feels high and she'll discuss it with her husband. She's very keen." },
    { role: "agent", kind: "question", text: "What did you promise?", targetField: "repPromise" },
    { role: "rep", text: "I promised to send a comparison sheet tomorrow." },
    { role: "agent", kind: "readback", text: "…Anything I got wrong?", targetField: null },
    { role: "rep", text: "No, that's right." },
    { role: "agent", kind: "closing", text: "Thanks.", targetField: null },
  );
  s.card.objection = { label: "EVIDENCE", text: "premium too high", sourceQuote: "She said the premium feels high" };
  return s;
};

const modelCard = () => {
  const c = emptyCard();
  c.context.customerRef = "Priya";
  c.objection = { label: "EVIDENCE", text: "premium feels high", sourceQuote: "She said the premium feels high" };
  c.repPromise = { label: "EVIDENCE", text: "send a comparison sheet tomorrow", sourceQuote: "I promised to send a comparison sheet tomorrow" };
  c.interest = { label: "IMPRESSION", quote: null, signal: null, sourceQuote: null };
  return c;
};

describe("CardBuilder", () => {
  it("returns the extracted card and a model draft that passes the checks", async () => {
    const draft = "Hi Priya, thank you for your time today. As promised, I'll send the comparison sheet tomorrow.";
    const { llm, requests } = scriptedLLM([{ card: modelCard(), language: "en", followUp: draft }]);
    const built = await new CardBuilder(llm).build(finished());
    expect(built.cardSource).toBe("builder");
    expect(built.card.repPromise.label).toBe("EVIDENCE");
    expect(built.followUp).toEqual({ text: draft, language: "en", source: "model", editedByRep: false });
    expect(requests[0]?.jsonSchema.name).toBe("vouch_final_card");
    expect(requests[0]?.messages[1]?.content).toContain("REP: I promised to send a comparison sheet tomorrow.");
  });

  it("downgrades an invented quote and never lets it score", async () => {
    const card = modelCard();
    card.customerActions = { label: "EVIDENCE", actions: ["signed the form"], sourceQuote: "she signed the proposal form" };
    const { llm } = scriptedLLM([{ card, language: "en", followUp: "Hi Priya, thanks for today." }]);
    const built = await new CardBuilder(llm).build(finished());
    expect(built.card.customerActions.label).toBe("UNKNOWN");
    expect(built.flags.customerActions).toContain("ungrounded");
    expect(scoreCard(built.card, built.flags).criteria[4]?.met).toBe(false);
  });

  it("replaces a draft that claims an unbacked agreement with the code template", async () => {
    const { llm } = scriptedLLM([{ card: modelCard(), language: "en", followUp: "Hi Priya, glad we agreed to go ahead with the policy!" }]);
    const built = await new CardBuilder(llm).build(finished());
    expect(built.followUp.source).toBe("template");
    expect(built.followUpProblems).toEqual(["claims-agreement"]);
    expect(built.followUp.text).toMatch(/^Hi Priya, thank you for your time today\. As promised, I'll send a comparison sheet tomorrow\./);
  });

  it("falls back to the interview card + template after two malformed outputs", async () => {
    const { llm, requests } = scriptedLLM([{ nope: 1 }, new ProviderError("bad-response", "not json")]);
    const s = finished();
    const built = await new CardBuilder(llm).build(s);
    expect(requests).toHaveLength(2);
    expect(built.cardSource).toBe("working");
    expect(built.card).toEqual(s.card);
    expect(built.followUp.source).toBe("template");
  });

  it("refuses an unfinished debrief and surfaces availability errors", async () => {
    const { llm } = scriptedLLM([{}]);
    await expect(new CardBuilder(llm).build(newSession({ phase: "readback" }))).rejects.toBeInstanceOf(SessionNotFinishedError);
    const down = scriptedLLM([new ProviderError("rate-limited", "busy")]);
    await expect(new CardBuilder(down.llm).build(finished())).rejects.toMatchObject({ kind: "rate-limited" });
  });
});
