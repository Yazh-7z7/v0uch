import { NextResponse } from "next/server";
import { transcribeTurn } from "@/application/transcribeTurn";
import { validateAudioUpload } from "@/server/audioUpload";
import { getServerConfig } from "@/server/config";
import { errorResponse, toErrorResponse } from "@/server/httpErrors";
import { createSpeechToText } from "@/server/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export interface TranscribeResponse {
  text: string;
  language: string | null;
  /** Server-measured provider latency. */
  sttMs: number;
}

/**
 * POST multipart/form-data with field "audio". Returns the transcript.
 * The audio is held in memory for this request only; it is never written to disk or logged.
 */
export async function POST(request: Request) {
  try {
    const config = getServerConfig();

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return errorResponse(400, "NO_AUDIO", "Expected a multipart upload with an 'audio' file.", false);
    }

    const upload = validateAudioUpload(form.get("audio"), config.STT_MAX_BYTES);
    if (!upload.ok) {
      const { status, code, message } = upload.problem;
      return errorResponse(status, code, message, status === 422);
    }

    const result = await transcribeTurn(createSpeechToText(config), upload.audio, upload.filename);
    const body: TranscribeResponse = { text: result.text, language: result.language ?? null, sttMs: result.latencyMs };
    return NextResponse.json(body);
  } catch (error) {
    return toErrorResponse(error);
  }
}
