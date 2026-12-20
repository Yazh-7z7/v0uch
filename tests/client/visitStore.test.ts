import { describe, expect, it } from "vitest";
import { parseRoute, routeHash, type AppRoute } from "@/client/appRoute";
import { journeyStep } from "@/client/journey";
import { MAX_VISITS, VISITS_KEY, createVisitStore, type KeyValueStorage } from "@/client/visitStore";
import { buildVisitCardExport } from "@/domain/visitCardExport";
import { newSession, specExampleCard } from "../helpers/fixtures";

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => void (data[k] = v),
    removeItem: (k) => void delete data[k],
  };
}

function exportFor(id: string, startedAt = "2026-12-20T10:00:00.000Z") {
  const session = newSession({ id, startedAt });
  return buildVisitCardExport({
    session,
    card: specExampleCard(),
    flags: {},
    followUp: null,
    cardSource: "builder",
    createdAt: new Date("2026-12-20T10:03:00Z"),
    cardShownAt: new Date("2026-12-20T10:02:30Z"),
    promptVersions: { interviewer: "interviewer.v2" },
    sttModel: null,
    llmModel: null,
  });
}

describe("visit store (on-device history)", () => {
  it("saves, lists newest first, gets and removes", () => {
    const s = createVisitStore(memoryStorage());
    s.save(exportFor("a", "2026-12-19T09:00:00.000Z"));
    s.save(exportFor("b", "2026-12-20T09:00:00.000Z"));
    expect(s.list().map((v) => v.id)).toEqual(["b", "a"]);
    expect(s.get("a")?.card.realityScore.total).toBe(2);
    s.remove("b");
    expect(s.list().map((v) => v.id)).toEqual(["a"]);
    expect(s.get("b")).toBeNull();
  });

  it("re-saving the same session updates it in place and keeps how it was used", () => {
    const s = createVisitStore(memoryStorage());
    s.save(exportFor("a"));
    s.markUsed("a", "whatsapp");
    s.markUsed("a", "whatsapp");
    s.markUsed("a", "card-json");
    s.save(exportFor("a"));
    expect(s.list()).toHaveLength(1);
    expect(s.get("a")?.usedVia).toEqual(["whatsapp", "card-json"]);
  });

  it("clear removes everything", () => {
    const mem = memoryStorage();
    const s = createVisitStore(mem);
    s.save(exportFor("a"));
    s.clear();
    expect(s.list()).toEqual([]);
    expect(mem.data[VISITS_KEY]).toBeUndefined();
  });

  it("skips corrupt JSON and entries that fail validation instead of trusting them", () => {
    const good = createVisitStore(memoryStorage());
    const visit = good.save(exportFor("ok"));
    const tampered = { ...visit, id: "bad", card: { ...visit.card, realityScore: { ...visit.card.realityScore, total: 9 } } };
    expect(createVisitStore(memoryStorage({ [VISITS_KEY]: "{not json" })).list()).toEqual([]);
    expect(createVisitStore(memoryStorage({ [VISITS_KEY]: JSON.stringify({ not: "an array" }) })).list()).toEqual([]);
    expect(createVisitStore(memoryStorage({ [VISITS_KEY]: JSON.stringify([visit, tampered, 42]) })).list().map((v) => v.id)).toEqual(["ok"]);
  });

  it(`keeps at most ${MAX_VISITS} visits`, () => {
    const s = createVisitStore(memoryStorage());
    for (let i = 0; i < MAX_VISITS + 5; i++) s.save(exportFor(`v${i}`, new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString()));
    expect(s.list()).toHaveLength(MAX_VISITS);
    expect(s.get("v0")).toBeNull();
  });

  it("works as a no-op without storage, and survives a storage that throws on write", () => {
    const none = createVisitStore(null);
    expect(() => none.save(exportFor("a"))).not.toThrow();
    expect(none.list()).toEqual([]);
    const full = createVisitStore({ getItem: () => null, setItem: () => { throw new Error("QuotaExceeded"); }, removeItem: () => {} });
    expect(() => full.save(exportFor("a"))).not.toThrow();
  });

  it("stores only the card export: no audio, no raw transcript turns", () => {
    const mem = memoryStorage();
    createVisitStore(mem).save(exportFor("a"));
    const stored = mem.data[VISITS_KEY]!;
    expect(stored).not.toMatch(/audio|blob|"turns"/i);
  });
});

describe("hash routes", () => {
  const routes: [string, AppRoute][] = [
    ["", { name: "home" }],
    ["#/", { name: "home" }],
    ["#/debrief", { name: "debrief" }],
    ["#/visits", { name: "visits" }],
    ["#/visits/", { name: "visits" }],
    ["#/visits/3f2a-11", { name: "visit", id: "3f2a-11" }],
    ["#/how-it-works", { name: "how" }],
    ["#/nope", { name: "home" }],
    ["#/visits/<script>", { name: "home" }],
  ];
  it.each(routes)("%s → %o", (hash, route) => expect(parseRoute(hash)).toEqual(route));
  it("round-trips every route", () => {
    for (const r of [{ name: "home" }, { name: "debrief" }, { name: "visits" }, { name: "visit", id: "abc-1" }, { name: "how" }] as AppRoute[])
      expect(parseRoute(routeHash(r))).toEqual(r);
  });
});

describe("journey step (Story → Questions → Review → Card → Send)", () => {
  const off = { cardShown: false, used: false, finished: false };
  it("follows the session phase during the interview", () => {
    expect(journeyStep("opening", off)).toBe(0);
    expect(journeyStep("questioning", off)).toBe(1);
    expect(journeyStep("readback", off)).toBe(2);
  });
  it("moves to Card, then Send once the rep shares or saves, then all done", () => {
    expect(journeyStep("final", { ...off, cardShown: true })).toBe(3);
    expect(journeyStep("final", { ...off, cardShown: true, used: true })).toBe(4);
    expect(journeyStep("final", { cardShown: true, used: true, finished: true })).toBe(5);
  });
});
