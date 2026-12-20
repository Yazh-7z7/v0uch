import { NextResponse } from "next/server";
import { z } from "zod";
import { SessionNotFinishedError, type BuiltCard } from "@/application/card/CardBuilder";
import { sessionSchema } from "@/domain/session";
import { CARD_BUILDER_PROMPT_VERSION } from "@/prompts/cardBuilder.v1";
import { PROMPT_VERSION as INTERVIEWER_PROMPT_VERSION } from "@/prompts/interviewer.v1";
import { getServerConfig } from "@/server/config";
import { errorResponse, toErrorResponse } from "@/server/httpErrors";
import { createCardBuilder } from "@/server/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BODY_BYTES = 200_000;
const cardRequestSchema = z.object({ session: sessionSchema });

export interface CardResponse extends BuiltCard {
  /** For the export's meta block: which models and prompt versions produced this card. */
  meta: { sttModel: string; llmModel: string; promptVersions: Record<string, string> };
}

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

    const built = await createCardBuilder(config).build(parsed.data.session);
    const body: CardResponse = {
      ...built,
      meta: {
        sttModel: config.STT_MODEL,
        llmModel: config.LLM_MODEL,
        promptVersions: { interviewer: INTERVIEWER_PROMPT_VERSION, cardBuilder: CARD_BUILDER_PROMPT_VERSION },
      },
    };
    return NextResponse.json(body);
  } catch (error) {
    if (error instanceof SessionNotFinishedError) return errorResponse(409, "SESSION_NOT_FINAL", error.message, false);
    return toErrorResponse(error);
  }
}
