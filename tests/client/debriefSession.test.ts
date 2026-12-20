import { describe, expect, it } from "vitest";
import { summaryRows } from "@/client/cardSummary";
import { createSession, lastAgentTurn, latencyRows, progressLabel, withLastTurnLatency } from "@/client/debriefSession";
import { sessionSchema, type Session } from "@/domain/session";
import { emptyCard } from "@/domain/visitCard";

describe("createSession", () => {
  it("is a valid session starting with the fixed opening question", () => {
    const s = createSession("abc", new Date("2026-12-20T10:00:00Z"));
    expect(sessionSchema.safeParse(s).success).toBe(true);
    expect(lastAgentTurn(s)?.text).toMatch(/How did the meeting go\?/);
    expect(progressLabel(s, 5)).toBe("Your account");
  });
});

describe("latency bookkeeping", () => {
  it("merges agent timings into the reply and pairs them with the rep turn", () => {
    let s: Session = createSession("abc", new Date());
    s = {
      ...s,
      phase: "questioning",
      turns: [
        ...s.turns,
        { role: "rep", text: "went well", latency: { recordMs: 30_000, endOfSpeech: "silence", uploadAndSttMs: 900, sttMs: 600 } },
        { role: "agent", kind: "question", text: "What did she say?", targetField: "interest" },
      ],
    };
    s = withLastTurnLatency(s, { llmMs: 700, ttsStartMs: 120, totalMs: 1_800 });
    expect(sessionSchema.safeParse(s).success).toBe(true);
    expect(latencyRows(s)).toEqual([
      { turn: 1, recordMs: 30_000, endOfSpeech: "silence", uploadAndSttMs: 900, sttMs: 600, llmMs: 700, ttsStartMs: 120, totalMs: 1_800 },
    ]);
    expect(progressLabel(s, 5)).toBe("Question 1 of 5");
  });
});

describe("summaryRows", () => {
  it("shows Unknown fields as empty, never a placeholder", () => {
    const rows = summaryRows(emptyCard());
    expect(rows).toHaveLength(6);
    expect(rows.every((r) => r.label === "UNKNOWN" && r.value === null)).toBe(true);
  });
  it("formats next step with who proposed the date", () => {
    const card = emptyCard();
    card.nextStep = { label: "EVIDENCE", action: "call back", date: "Friday", dateProposedBy: "customer", sourceQuote: "she said call me Friday" };
    expect(summaryRows(card).find((r) => r.field === "nextStep")?.value).toBe("call back · Friday · (date from: customer)");
  });
});
