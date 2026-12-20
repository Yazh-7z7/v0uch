import { describe, expect, it } from "vitest";
import { DebriefService, SessionFinalizedError, composeQuestion } from "@/application/debrief/DebriefService";
import { ProviderError } from "@/application/errors";
import { questionsAsked } from "@/domain/questionBudget";
import { emptyCard, type CardField } from "@/domain/visitCard";
import { ask, newSession, readback, scriptedLLM } from "../helpers/fixtures";

const FIELDS: CardField[] = ["nextStep", "decisionMakers", "interest", "objection", "customerActions", "repPromise"];

describe("DebriefService: question budget (spec hard rule, enforced in code)", () => {
  it("a model that always wants to ask gets exactly 5 questions, then a read-back", async () => {
    // A different field every time so only the budget stops it.
    const { llm } = scriptedLLM(FIELDS.map((f) => ask(f)));
    const service = new DebriefService(llm);
    let session = newSession();
    const kinds: string[] = [];
    for (let i = 0; i < 6; i++) {
      const r = await service.nextTurn(session, `answer ${i} with some detail`);
      session = r.session;
      kinds.push(r.agentTurn.kind);
      if (r.agentTurn.kind === "readback") expect(r.fallback).toBe("budget");
    }
    expect(kinds).toEqual(["question", "question", "question", "question", "question", "readback"]);
    expect(questionsAsked(session)).toBe(5);
    expect(session.phase).toBe("readback");
  });

  it("re-derives the count from turns: a tampered phase can't buy extra questions", async () => {
    const { llm } = scriptedLLM([ask("repPromise")]);
    const turns = newSession().turns;
    for (let i = 0; i < 5; i++) {
      turns.push({ role: "rep", text: "x" }, { role: "agent", kind: "question", text: "Q?", targetField: FIELDS[i]! });
    }
    const r = await new DebriefService(llm).nextTurn(newSession({ turns, phase: "questioning" }), "more");
    expect(r.agentTurn.kind).toBe("readback");
  });

  it("respects a lower configured maximum", async () => {
    const { llm } = scriptedLLM(FIELDS.map((f) => ask(f)));
    const service = new DebriefService(llm, 2);
    let s = newSession();
    const kinds: string[] = [];
    for (let i = 0; i < 3; i++) {
      const r = await service.nextTurn(s, "detail");
      s = r.session;
      kinds.push(r.agentTurn.kind);
    }
    expect(kinds).toEqual(["question", "question", "readback"]);
  });
});

describe("DebriefService: one question per turn, no redundant questions", () => {
  it("joins acknowledgement + question and strips any question from the acknowledgement", () => {
    expect(composeQuestion("Great. Was it a good meeting? Thanks for the detail.", "Who else decides?")).toBe("Great. Thanks for the detail. Who else decides?");
    expect(composeQuestion("", "What did they say?")).toBe("What did they say?");
  });

  it("never re-asks a field (e.g. after 'I don't know')", async () => {
    const card = emptyCard(); // decisionMakers stays UNKNOWN after "pata nahi"
    const { llm } = scriptedLLM([ask("decisionMakers", "Who else is involved?", card), ask("decisionMakers", "Anyone else involved?", card)]);
    const service = new DebriefService(llm);
    const first = await service.nextTurn(newSession(), "Met Priya about health cover, it went well.");
    expect(first.agentTurn).toMatchObject({ kind: "question", targetField: "decisionMakers" });
    const second = await service.nextTurn(first.session, "Pata nahi, I don't know who else decides.");
    // The model's repeat is rejected in code and replaced by a fixed question for the next weak field.
    expect(second.fallback).toBe("replaced");
    expect(second.agentTurn).toMatchObject({ kind: "question", targetField: "nextStep" });
    expect(second.agentTurn.text).toMatch(/did they suggest the date, or did you\?$/);
    expect(second.session.card.decisionMakers.label).toBe("UNKNOWN");
  });

  it("never asks about a field that is already EVIDENCE", async () => {
    const card = emptyCard();
    card.objection = { label: "EVIDENCE", text: "premium too high", sourceQuote: "she said the premium feels high" };
    const { llm } = scriptedLLM([ask("objection", "What was their concern?", card)]);
    const r = await new DebriefService(llm).nextTurn(newSession(), "Good meeting, she said the premium feels high.");
    expect(r.fallback).toBe("replaced");
    expect(r.agentTurn.targetField).not.toBe("objection");
  });

  it("reads back when every field is Evidence or already asked (no replacement left)", async () => {
    const card = emptyCard();
    const turns = newSession().turns;
    for (const f of ["nextStep", "decisionMakers", "interest", "customerActions"] as const) {
      turns.push({ role: "rep", text: "x" }, { role: "agent", kind: "question", text: "Q?", targetField: f });
    }
    card.objection = { label: "EVIDENCE", text: "price", sourceQuote: "she said the price is high" };
    card.repPromise = { label: "EVIDENCE", text: "send the sheet", sourceQuote: "I promised to send the sheet" };
    const { llm } = scriptedLLM([ask("objection", "What was their concern?", card)]);
    const r = await new DebriefService(llm, 5).nextTurn(newSession({ turns, phase: "questioning" }), "she said the price is high and I promised to send the sheet");
    expect(r.agentTurn.kind).toBe("readback");
    expect(r.fallback).toBe("redundant");
  });

  it("live bug 2026-12-20: 'she loved the plan' is never Evidence of interest", async () => {
    const card = emptyCard();
    card.interest = { label: "EVIDENCE", quote: "she loved the plan", signal: "positive", sourceQuote: "she loved the plan" };
    const { llm } = scriptedLLM([readback(undefined, card)]);
    const r = await new DebriefService(llm).nextTurn(newSession(), "It went really well, she loved the plan and it is as good as closed.");
    expect(r.session.card.interest.label).toBe("IMPRESSION");
    expect(r.session.flags.interest).toEqual(["notCustomerWords"]);
  });
});

describe("DebriefService: grounding and no fabrication", () => {
  it("a quote the rep never said can't stay EVIDENCE", async () => {
    const card = emptyCard();
    card.interest = { label: "EVIDENCE", quote: "I want to buy today", signal: "positive", sourceQuote: "she said I want to buy today" };
    const { llm } = scriptedLLM([readback(undefined, card)]);
    const r = await new DebriefService(llm).nextTurn(newSession(), "They were very interested, it's as good as closed.");
    expect(r.session.card.interest.label).toBe("UNKNOWN");
    expect(r.session.card.interest.quote).toBeNull();
    expect(r.session.flags.interest).toContain("ungrounded");
  });
});

describe("DebriefService: read-back, correction, final", () => {
  it("uses the model's read-back when it chooses to read back", async () => {
    const { llm } = scriptedLLM([readback("She said the premium feels high. Who decides is unknown. Anything I got wrong?")]);
    const r = await new DebriefService(llm).nextTurn(newSession(), "She said the premium feels high.");
    expect(r.agentTurn).toMatchObject({ kind: "readback", text: "She said the premium feels high. Who decides is unknown. Anything I got wrong?" });
    expect(r.fallback).toBeNull();
  });

  it("a correction turn finalises the session and does not count as a question", async () => {
    const corrected = emptyCard();
    corrected.repPromise = { label: "EVIDENCE", text: "send a comparison sheet", sourceQuote: "I promised to send a comparison sheet" };
    const { llm, requests } = scriptedLLM([readback(), { card: corrected, language: "en", closing: "Thanks, all noted. Anything else?" }]);
    const service = new DebriefService(llm);
    const rb = await service.nextTurn(newSession(), "She said the premium feels high.");
    const fin = await service.nextTurn(rb.session, "Also, I promised to send a comparison sheet.");
    expect(fin.agentTurn.kind).toBe("closing");
    expect(fin.agentTurn.text).toBe("Thanks, all noted."); // trailing question removed
    expect(fin.session.phase).toBe("final");
    expect(fin.session.card.repPromise.label).toBe("EVIDENCE");
    expect(questionsAsked(fin.session)).toBe(0);
    expect(requests[1]?.messages[1]?.content).toContain("MODE: correction");
  });

  it("refuses any turn after FINAL, without calling the model", async () => {
    const { llm, requests } = scriptedLLM([ask("interest")]);
    await expect(new DebriefService(llm).nextTurn(newSession({ phase: "final" }), "one more thing")).rejects.toBeInstanceOf(SessionFinalizedError);
    expect(requests).toHaveLength(0);
  });
});

describe("DebriefService: malformed model output", () => {
  it("retries once on schema-invalid output, then succeeds", async () => {
    const { llm, requests } = scriptedLLM([{ nonsense: true }, ask("nextStep")]);
    const r = await new DebriefService(llm).nextTurn(newSession(), "detail");
    expect(requests).toHaveLength(2);
    expect(r.agentTurn.kind).toBe("question");
  });

  it("falls back to a template read-back after two bad outputs (no crash, no invented content)", async () => {
    const { llm } = scriptedLLM([{ bad: 1 }, new ProviderError("bad-response", "not json")]);
    const r = await new DebriefService(llm).nextTurn(newSession(), "detail");
    expect(r.agentTurn.kind).toBe("readback");
    expect(r.fallback).toBe("malformed");
    expect(r.agentTurn.text).toMatch(/Anything I got wrong\?$/);
  });

  it("surfaces availability errors so the rep can retry the same turn", async () => {
    const { llm } = scriptedLLM([new ProviderError("rate-limited", "busy")]);
    const input = newSession();
    await expect(new DebriefService(llm).nextTurn(input, "detail")).rejects.toMatchObject({ kind: "rate-limited" });
    expect(input.turns).toHaveLength(1); // caller's session untouched
  });
});

describe("DebriefService: prompt context", () => {
  it("sends the same system prompt, the budget state and only this debrief", async () => {
    const { llm, requests } = scriptedLLM([ask("nextStep")]);
    await new DebriefService(llm).nextTurn(newSession(), "Met Ravi at his clinic.");
    const [system, user] = requests[0]!.messages;
    expect(system?.content).toContain("sceptical of adjectives, not of people");
    expect(user?.content).toContain("QUESTIONS_ASKED: 0 of 5");
    expect(user?.content).toContain("REP: Met Ravi at his clinic.");
    expect(requests[0]!.jsonSchema.name).toBe("vouch_interviewer_turn");
  });
});
