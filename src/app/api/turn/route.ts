import { NextResponse } from "next/server";
import { z } from "zod";
import { SessionFinalizedError, type TurnFallback } from "@/application/debrief/DebriefService";
import { sessionSchema, repTurnSchema, type AgentTurn, type Session } from "@/domain/session";
import { getServerConfig } from "@/server/config";
import { errorResponse, toErrorResponse } from "@/server/httpErrors";
import { createDebriefService } from "@/server/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BODY_BYTES = 200_000;

const turnRequestSchema = z.object({
  session: sessionSchema,
  repText: z.string().trim().min(1, "The answer was empty.").max(4_000),
  repLatency: repTurnSchema.shape.latency,
});

export interface TurnResponse {
  session: Session;
  agentTurn: AgentTurn;
  /** Server-measured model latency for this turn. */
  llmMs: number;
  fallback: TurnFallback;
}

/** POST { session, repText, repLatency? } → the next thing v0uch says, plus the updated session. */
export async function POST(request: Request) {
  try {
    const config = getServerConfig();
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return errorResponse(413, "TOO_LARGE", "This debrief is too long to process.", false);

    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      return errorResponse(400, "BAD_REQUEST", "Expected a JSON body.", false);
    }
    const parsed = turnRequestSchema.safeParse(json);
    if (!parsed.success) {
      return errorResponse(400, "BAD_REQUEST", parsed.error.issues[0]?.message ?? "Invalid request.", false);
    }

    const { session, repText, repLatency } = parsed.data;
    const result = await createDebriefService(config).nextTurn(session, repText, repLatency);
    const body: TurnResponse = { session: result.session, agentTurn: result.agentTurn, llmMs: result.llmMs, fallback: result.fallback };
    return NextResponse.json(body);
  } catch (error) {
    if (error instanceof SessionFinalizedError) return errorResponse(409, "SESSION_FINAL", error.message, false);
    return toErrorResponse(error);
  }
}
