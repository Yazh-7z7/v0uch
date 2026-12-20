import { NextResponse } from "next/server";
import { z } from "zod";
import { SessionNotFinishedError, type BuiltCard } from "@/application/card/CardBuilder";
import { sessionSchema } from "@/domain/session";
import { getServerConfig } from "@/server/config";
import { errorResponse, toErrorResponse } from "@/server/httpErrors";
import { createCardBuilder } from "@/server/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BODY_BYTES = 200_000;
const cardRequestSchema = z.object({ session: sessionSchema });

export type CardResponse = BuiltCard;

/** POST { session } (finished debrief) → final card fields, grounding flags and a follow-up draft. No score: the client computes it with domain code. */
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
    const parsed = cardRequestSchema.safeParse(json);
    if (!parsed.success) return errorResponse(400, "BAD_REQUEST", parsed.error.issues[0]?.message ?? "Invalid request.", false);

    const body: CardResponse = await createCardBuilder(config).build(parsed.data.session);
    return NextResponse.json(body);
  } catch (error) {
    if (error instanceof SessionNotFinishedError) return errorResponse(409, "SESSION_NOT_FINAL", error.message, false);
    return toErrorResponse(error);
  }
}
