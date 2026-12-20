import { NextResponse } from "next/server";
import { ConfigError, getServerConfig } from "@/server/config";

export const dynamic = "force-dynamic";

/** Reports whether server config is valid, without exposing any secret values. */
export function GET() {
  try {
    const config = getServerConfig();
    return NextResponse.json({
      ok: true,
      sttModel: config.STT_MODEL,
      llmModel: config.LLM_MODEL,
      maxFollowUpQuestions: config.MAX_FOLLOW_UP_QUESTIONS,
    });
  } catch (error) {
    if (error instanceof ConfigError) {
      return NextResponse.json({ ok: false, error: "CONFIG_INVALID", issues: error.issues }, { status: 500 });
    }
    throw error;
  }
}
