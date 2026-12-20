/**
 * Debrief session: the ordered turns of one debrief (bounded to this visit, no cross-visit memory).
 * The client holds it; the server validates it on every turn and re-derives the question count.
 */
import { z } from "zod";
import { cardFieldSchema, workingCardSchema, type CardField } from "./visitCard";

export const PHASES = ["opening", "questioning", "readback", "final"] as const;
export const phaseSchema = z.enum(PHASES);
export type Phase = z.infer<typeof phaseSchema>;

export const languageSchema = z.enum(["en", "hi", "hinglish"]);
export type DebriefLanguage = z.infer<typeof languageSchema>;

const latencySchema = z
  .object({
    recordMs: z.number().nonnegative().optional(),
    endOfSpeech: z.enum(["manual", "silence", "max-duration", "typed"]).optional(),
    uploadAndSttMs: z.number().nonnegative().optional(),
    sttMs: z.number().nonnegative().optional(),
    llmMs: z.number().nonnegative().optional(),
    ttsStartMs: z.number().nonnegative().optional(),
    totalMs: z.number().nonnegative().optional(),
  })
  .strict();
export type TurnLatency = z.infer<typeof latencySchema>;

const MAX_TURN_CHARS = 4_000;

export const agentTurnSchema = z.object({
  role: z.literal("agent"),
  kind: z.enum(["opening", "question", "readback", "closing"]),
  text: z.string().min(1).max(MAX_TURN_CHARS),
  targetField: cardFieldSchema.nullable(),
  latency: latencySchema.optional(),
});
export const repTurnSchema = z.object({
  role: z.literal("rep"),
  text: z.string().min(1).max(MAX_TURN_CHARS),
  latency: latencySchema.optional(),
});
export const turnSchema = z.discriminatedUnion("role", [agentTurnSchema, repTurnSchema]);
export type AgentTurn = z.infer<typeof agentTurnSchema>;
export type RepTurn = z.infer<typeof repTurnSchema>;
export type Turn = z.infer<typeof turnSchema>;

export const sessionSchema = z.object({
  id: z.string().min(1).max(100),
  startedAt: z.string().max(40),
  phase: phaseSchema,
  language: languageSchema,
  turns: z.array(turnSchema).min(1).max(20),
  card: workingCardSchema,
  flags: z.partialRecord(cardFieldSchema, z.array(z.enum(["ungrounded", "editedByRep"]))).default({}),
});
export type Session = z.infer<typeof sessionSchema>;

/** The fixed opening (spec: "The agent opens with one question: how did the meeting go?"). No LLM call needed. */
export const OPENING_TEXT = "Hi, I'm v0uch. How did the meeting go? Tell me in your own words, in English or Hindi.";

export function repTranscript(session: Pick<Session, "turns">): string {
  return session.turns
    .filter((t): t is RepTurn => t.role === "rep")
    .map((t) => t.text)
    .join("\n");
}

export function askedFields(session: Pick<Session, "turns">): CardField[] {
  return session.turns.flatMap((t) => (t.role === "agent" && t.kind === "question" && t.targetField ? [t.targetField] : []));
}
