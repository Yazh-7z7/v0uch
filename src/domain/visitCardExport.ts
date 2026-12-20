/**
 * The finished visit card as exported JSON (spec: "JSON export"), and the session log
 * (transcript + per-turn latency; never audio). Pure functions; score and NBA are computed here
 * by the same domain code the card screen uses, never taken from the LLM.
 */
import { z } from "zod";
import { followUpSchema, type FollowUp } from "./followUp";
import { nextBestAction } from "./nextBestAction";
import { questionsAsked } from "./questionBudget";
import { scoreCard } from "./scoring";
import { languageSchema, type Session, type TurnLatency } from "./session";
import { CARD_FIELDS, cardFieldSchema, labelSchema, workingCardSchema, type CardFlags, type WorkingCard } from "./visitCard";

export const EXPORT_SCHEMA_VERSION = "1";

const criterionSchema = z.object({
  id: z.number().int().min(1).max(5),
  label: z.string(),
  met: z.boolean(),
  reason: z.string(),
  supportingQuote: z.string().nullable(),
});

export const exportMetaSchema = z.object({
  schemaVersion: z.literal(EXPORT_SCHEMA_VERSION),
  sessionId: z.string(),
  createdAt: z.string(),
  startedAt: z.string(),
  /** Start → card shown (spec target: ≤ 3 minutes). */
  debriefDurationMs: z.number().int().nonnegative().nullable(),
  questionsAsked: z.number().int().min(0).max(5),
  language: languageSchema,
  promptVersions: z.record(z.string(), z.string()),
  sttModel: z.string().nullable(),
  llmModel: z.string().nullable(),
  /** "builder" = final extraction pass; "working" = interview card (final pass failed). */
  cardSource: z.enum(["builder", "working"]),
});
export type ExportMeta = z.infer<typeof exportMetaSchema>;

export const visitCardExportSchema = z.object({
  meta: exportMetaSchema,
  card: workingCardSchema,
  flags: z.partialRecord(cardFieldSchema, z.array(z.enum(["ungrounded", "editedByRep"]))),
  /** Per-field label summary for a quick read by a manager. */
  labels: z.record(cardFieldSchema, labelSchema),
  realityScore: z.object({ total: z.number().int().min(0).max(5), computedBy: z.literal("code"), criteria: z.array(criterionSchema).length(5) }),
  nextBestAction: z.object({ text: z.string(), targets: z.number().int().min(1).max(5).nullable(), computedBy: z.literal("code") }),
  followUp: followUpSchema.nullable(),
});
export type VisitCardExport = z.infer<typeof visitCardExportSchema>;

export interface ExportInput {
  session: Session;
  card: WorkingCard;
  flags: CardFlags;
  followUp: FollowUp | null;
  cardSource: "builder" | "working";
  createdAt: Date;
  cardShownAt: Date | null;
  promptVersions: Record<string, string>;
  sttModel: string | null;
  llmModel: string | null;
}

export function buildVisitCardExport(input: ExportInput): VisitCardExport {
  const { session, card, flags } = input;
  const score = scoreCard(card, flags);
  const nba = nextBestAction(card, score);
  const started = Date.parse(session.startedAt);
  const labels = Object.fromEntries(CARD_FIELDS.map((f) => [f, card[f].label])) as VisitCardExport["labels"];
  return visitCardExportSchema.parse({
    meta: {
      schemaVersion: EXPORT_SCHEMA_VERSION,
      sessionId: session.id,
      createdAt: input.createdAt.toISOString(),
      startedAt: session.startedAt,
      debriefDurationMs: input.cardShownAt && Number.isFinite(started) ? Math.max(0, input.cardShownAt.getTime() - started) : null,
      questionsAsked: questionsAsked(session),
      language: session.language,
      promptVersions: input.promptVersions,
      sttModel: input.sttModel,
      llmModel: input.llmModel,
      cardSource: input.cardSource,
    },
    card,
    flags,
    labels,
    realityScore: { total: score.total, computedBy: "code", criteria: score.criteria },
    nextBestAction: { text: nba.text, targets: nba.targets, computedBy: "code" },
    followUp: input.followUp,
  });
}

export const sessionLogSchema = z.object({
  schemaVersion: z.literal(EXPORT_SCHEMA_VERSION),
  sessionId: z.string(),
  startedAt: z.string(),
  finishedAt: z.string().nullable(),
  language: languageSchema,
  promptVersions: z.record(z.string(), z.string()),
  containsAudio: z.literal(false),
  turns: z.array(
    z.object({
      index: z.number().int().nonnegative(),
      role: z.enum(["agent", "rep"]),
      kind: z.enum(["opening", "question", "readback", "closing", "answer"]),
      text: z.string(),
      targetField: cardFieldSchema.nullable(),
      latency: z.record(z.string(), z.union([z.number(), z.string()])).nullable(),
    }),
  ),
  /** One row per rep answer: its own timings plus the reply it produced (record → STT → LLM → TTS start). */
  latencySummary: z.object({
    turns: z.number().int().nonnegative(),
    medianTotalMs: z.number().nullable(),
    maxTotalMs: z.number().nullable(),
    medianSttMs: z.number().nullable(),
    medianLlmMs: z.number().nullable(),
  }),
  card: visitCardExportSchema.nullable(),
});
export type SessionLog = z.infer<typeof sessionLogSchema>;

function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : Math.round((s[mid - 1]! + s[mid]!) / 2);
}

export function buildSessionLog(
  session: Session,
  opts: { finishedAt: Date | null; promptVersions: Record<string, string>; card: VisitCardExport | null },
): SessionLog {
  const replies: TurnLatency[] = [];
  session.turns.forEach((t, i) => {
    if (t.role !== "rep") return;
    const next = session.turns[i + 1];
    replies.push({ ...t.latency, ...(next?.role === "agent" ? next.latency : {}) });
  });
  const nums = (k: keyof TurnLatency) => replies.map((r) => r[k]).filter((v): v is number => typeof v === "number");
  const totals = nums("totalMs");

  return sessionLogSchema.parse({
    schemaVersion: EXPORT_SCHEMA_VERSION,
    sessionId: session.id,
    startedAt: session.startedAt,
    finishedAt: opts.finishedAt?.toISOString() ?? null,
    language: session.language,
    promptVersions: opts.promptVersions,
    containsAudio: false,
    turns: session.turns.map((t, index) => ({
      index,
      role: t.role,
      kind: t.role === "agent" ? t.kind : "answer",
      text: t.text,
      targetField: t.role === "agent" ? t.targetField : null,
      latency: t.latency ?? null,
    })),
    latencySummary: {
      turns: replies.length,
      medianTotalMs: median(totals),
      maxTotalMs: totals.length ? Math.max(...totals) : null,
      medianSttMs: median(nums("uploadAndSttMs")),
      medianLlmMs: median(nums("llmMs")),
    },
    card: opts.card,
  });
}

/** Filenames carry no customer name (privacy): date + short session id. */
export function exportFilename(kind: "card" | "session-log", session: Pick<Session, "id" | "startedAt">): string {
  const day = session.startedAt.slice(0, 10).replace(/[^0-9-]/g, "") || "debrief";
  const id = session.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) || "session";
  return `v0uch-${kind}-${day}-${id}.json`;
}
