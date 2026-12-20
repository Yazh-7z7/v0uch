import type { TranscriptFailure, TranscriptResult } from "@/client/transcribeClient";

export type TranscriptionView =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; result: TranscriptResult }
  | { status: "error"; failure: TranscriptFailure };

export function TranscriptPanel({ view, onRetry }: { view: TranscriptionView; onRetry: () => void }) {
  if (view.status === "idle") return null;
  if (view.status === "loading") {
    return (
      <div className="mt-4 rounded-xl border border-line bg-white p-4 text-sm text-muted" aria-live="polite">
        Transcribing…
      </div>
    );
  }
  if (view.status === "error") {
    return (
      <div role="alert" className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm">
        <p className="font-medium text-orange-900">Couldn&apos;t transcribe that</p>
        <p className="mt-1 text-orange-900/80">{view.failure.message}</p>
        {view.failure.retryable && (
          <button type="button" onClick={onRetry} className="mt-3 rounded-lg bg-orange-700 px-4 py-2 font-medium text-white">
            Try again
          </button>
        )}
      </div>
    );
  }
  const { text, language, sttMs, uploadAndSttMs } = view.result;
  return (
    <div className="mt-4 rounded-xl border border-line bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">What I heard</p>
      <p className="mt-1 whitespace-pre-wrap text-base leading-relaxed">{text}</p>
      <p className="mt-3 text-xs text-muted">
        {language ? `Language: ${language} · ` : ""}transcription {(sttMs / 1000).toFixed(1)} s · total round trip{" "}
        {(uploadAndSttMs / 1000).toFixed(1)} s
      </p>
    </div>
  );
}
