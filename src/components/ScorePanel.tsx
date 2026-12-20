import type { NextBestAction } from "@/domain/nextBestAction";
import type { RealityScore } from "@/domain/scoring";

/** Reality score (computed by code) with a reason per criterion, plus the rule-based next best action. */
export function ScorePanel({ score, action }: { score: RealityScore; action: NextBestAction }) {
  return (
    <div className="rounded-xl border border-line bg-white">
      <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
        <h2 className="text-base font-semibold">Reality score</h2>
        <p className="text-2xl font-semibold tabular-nums">
          {score.total}
          <span className="text-base font-normal text-muted">/5</span>
        </p>
      </div>
      <ul className="space-y-2 px-4 py-3 text-sm">
        {score.criteria.map((c) => (
          <li key={c.id} className="flex gap-2">
            <span aria-hidden className={c.met ? "text-evidence" : "text-muted"}>
              {c.met ? "✓" : "○"}
            </span>
            <span>
              <span className="font-medium">{c.label}.</span> <span className="text-muted">{c.reason}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="px-4 pb-1 text-xs text-muted">One point per line, counted by fixed rules from Evidence only, never by the AI.</p>
      <div className="mt-2 border-t border-line px-4 py-3">
        <p className="text-xs font-medium text-muted">Next best action</p>
        <p className="mt-0.5 text-base font-medium">{action.text}</p>
      </div>
    </div>
  );
}
