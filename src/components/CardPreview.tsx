import { summaryRows } from "@/client/cardSummary";
import { latencyRows } from "@/client/debriefSession";
import { nextBestAction } from "@/domain/nextBestAction";
import { scoreCard } from "@/domain/scoring";
import type { Session } from "@/domain/session";
import { LabelBadge } from "./LabelBadge";
import { ScorePanel } from "./ScorePanel";

/** Visit-card preview after the debrief: fields, reality score and next best action. Edits, follow-up and exports come in T2.2–T2.4. */
export function CardPreview({ session }: { session: Session }) {
  const rows = summaryRows(session.card);
  const timings = latencyRows(session);
  const score = scoreCard(session.card, session.flags);
  const action = nextBestAction(session.card, score);
  return (
    <div className="mt-4 space-y-4">
      <ScorePanel score={score} action={action} />
      <div className="rounded-xl border border-line bg-white">
        <h2 className="border-b border-line px-4 py-3 text-base font-semibold">
          Visit card <span className="font-normal text-muted">(preview)</span>
        </h2>
        <ul className="divide-y divide-line">
          {rows.map((row) => (
            <li key={row.field} className="px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">{row.title}</span>
                <LabelBadge label={row.label} />
              </div>
              <p className={`mt-1 text-sm ${row.value ? "" : "text-muted"}`}>{row.value ?? "Not established"}</p>
              {row.sourceQuote && <p className="mt-1 text-xs text-muted">You said: “{row.sourceQuote}”</p>}
              {session.flags[row.field]?.includes("ungrounded") && (
                <p className="mt-1 text-xs text-impression">Marked unknown: the quote wasn&apos;t found in what you said.</p>
              )}
            </li>
          ))}
        </ul>
      </div>

      <details className="rounded-xl border border-line bg-white px-4 py-3 text-sm">
        <summary className="cursor-pointer font-medium">Turn timings (ms)</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left font-mono text-xs tabular-nums">
            <thead className="text-muted">
              <tr>
                <th className="pr-2">#</th>
                <th className="pr-2">rec</th>
                <th className="pr-2">stt</th>
                <th className="pr-2">llm</th>
                <th className="pr-2">tts</th>
                <th>total</th>
              </tr>
            </thead>
            <tbody>
              {timings.map((r) => (
                <tr key={r.turn}>
                  <td className="pr-2">{r.turn}</td>
                  <td className="pr-2">{r.recordMs ?? (r.endOfSpeech === "typed" ? "typed" : "–")}</td>
                  <td className="pr-2">{r.uploadAndSttMs ?? "–"}</td>
                  <td className="pr-2">{r.llmMs ?? "–"}</td>
                  <td className="pr-2">{r.ttsStartMs ?? "–"}</td>
                  <td>{r.totalMs ?? "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-muted">total = end of your answer → v0uch starts replying.</p>
        </div>
      </details>
    </div>
  );
}
