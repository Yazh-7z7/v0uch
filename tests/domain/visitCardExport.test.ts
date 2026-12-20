import { describe, expect, it } from "vitest";
import { applyFieldEdit } from "@/domain/cardEdits";
import type { Session } from "@/domain/session";
import { buildSessionLog, buildVisitCardExport, exportFilename, sessionLogSchema, visitCardExportSchema, type ExportInput } from "@/domain/visitCardExport";
import { newSession, specExampleCard } from "../helpers/fixtures";

const finishedSession = (): Session => {
  const s = newSession({ phase: "final", language: "hinglish", startedAt: "2026-12-20T10:00:00.000Z", id: "3f2a9c1e-77aa-4b1b-9e3d-000000000001" });
  s.turns.push(
    { role: "rep", text: "Unhone bola premium thoda zyada hai.", latency: { recordMs: 41_000, endOfSpeech: "silence", uploadAndSttMs: 900, sttMs: 620 } },
    { role: "agent", kind: "question", text: "Date kisne propose ki?", targetField: "nextStep", latency: { llmMs: 700, ttsStartMs: 150, totalMs: 1_900 } },
    { role: "rep", text: "Maine Friday bola.", latency: { endOfSpeech: "typed" } },
    { role: "agent", kind: "readback", text: "… Kuch galat hai?", targetField: null, latency: { llmMs: 800, ttsStartMs: 120, totalMs: 1_100 } },
    { role: "rep", text: "Sahi hai.", latency: { recordMs: 2_000, endOfSpeech: "silence", uploadAndSttMs: 700, sttMs: 400 } },
    { role: "agent", kind: "closing", text: "Thanks!", targetField: null, latency: { llmMs: 500, ttsStartMs: 100, totalMs: 1_500 } },
  );
  return s;
};

const input = (over: Partial<ExportInput> = {}): ExportInput => ({
  session: finishedSession(),
  card: specExampleCard(),
  flags: {},
  followUp: { text: "Namaste, comparison sheet aaj bhejta hoon.", language: "hinglish", source: "model", editedByRep: false },
  cardSource: "builder",
  createdAt: new Date("2026-12-20T10:03:00.000Z"),
  cardShownAt: new Date("2026-12-20T10:02:30.000Z"),
  promptVersions: { interviewer: "interviewer.v1", cardBuilder: "cardBuilder.v1" },
  sttModel: "whisper-large-v3",
  llmModel: "openai/gpt-oss-20b",
  ...over,
});

describe("buildVisitCardExport", () => {
  it("embeds the code-computed score and NBA, labels, meta and follow-up", () => {
    const out = buildVisitCardExport(input());
    expect(out.realityScore.total).toBe(2);
    expect(out.realityScore.computedBy).toBe("code");
    expect(out.nextBestAction.text).toBe("Send a comparison sheet today; ask for a call with both decision makers.");
    expect(out.labels).toEqual({ interest: "EVIDENCE", nextStep: "IMPRESSION", decisionMakers: "EVIDENCE", objection: "EVIDENCE", repPromise: "EVIDENCE", customerActions: "UNKNOWN" });
    expect(out.meta).toMatchObject({ schemaVersion: "1", questionsAsked: 1, debriefDurationMs: 150_000, language: "hinglish", cardSource: "builder" });
  });

  it("round-trips through JSON and the schema (what the manager receives is valid)", () => {
    const out = buildVisitCardExport(input());
    expect(visitCardExportSchema.parse(JSON.parse(JSON.stringify(out)))).toEqual(out);
  });

  it("reflects rep edits: flags travel with the card and the score is recomputed", () => {
    const base = specExampleCard();
    const r = applyFieldEdit(base, {}, { field: "nextStep", label: "EVIDENCE", action: "call", date: "Friday", dateProposedBy: "agreed" });
    const out = buildVisitCardExport(input({ card: r.card, flags: r.flags }));
    expect(out.realityScore.total).toBe(3);
    expect(out.flags.nextStep).toEqual(["editedByRep"]);
  });

  it("represents Unknown without placeholders and allows no follow-up", () => {
    const out = buildVisitCardExport(input({ followUp: null, cardShownAt: null }));
    expect(out.card.customerActions).toEqual({ label: "UNKNOWN", actions: [], sourceQuote: null });
    expect(out.followUp).toBeNull();
    expect(out.meta.debriefDurationMs).toBeNull();
    expect(JSON.stringify(out)).not.toMatch(/N\/A|"unknown"/);
  });
});

describe("buildSessionLog", () => {
  it("has the transcript and per-turn latency, never audio", () => {
    const s = finishedSession();
    const log = buildSessionLog(s, { finishedAt: new Date("2026-12-20T10:02:30.000Z"), promptVersions: { interviewer: "interviewer.v1" }, card: null });
    expect(log.containsAudio).toBe(false);
    expect(log.turns).toHaveLength(7);
    expect(log.turns[1]).toEqual({ index: 1, role: "rep", kind: "answer", text: "Unhone bola premium thoda zyada hai.", targetField: null, latency: { recordMs: 41_000, endOfSpeech: "silence", uploadAndSttMs: 900, sttMs: 620 } });
    expect(log.turns[2]?.targetField).toBe("nextStep");
    expect(log.latencySummary).toEqual({ turns: 3, medianTotalMs: 1_500, maxTotalMs: 1_900, medianSttMs: 800, medianLlmMs: 700 });
    expect(sessionLogSchema.parse(JSON.parse(JSON.stringify(log)))).toEqual(log);
    expect(JSON.stringify(log)).not.toMatch(/blob:|data:audio|base64/);
  });

  it("can include the card export", () => {
    const log = buildSessionLog(finishedSession(), { finishedAt: null, promptVersions: {}, card: buildVisitCardExport(input()) });
    expect(log.card?.realityScore.total).toBe(2);
    expect(log.finishedAt).toBeNull();
  });
});

describe("exportFilename", () => {
  it("uses the date and a short id, never the customer's name", () => {
    expect(exportFilename("card", { id: "3f2a9c1e-77aa", startedAt: "2026-12-20T10:00:00.000Z" })).toBe("v0uch-card-2026-12-20-3f2a9c1e.json");
    expect(exportFilename("session-log", { id: "../x", startedAt: "" })).toBe("v0uch-session-log-debrief-x.json");
  });
});
