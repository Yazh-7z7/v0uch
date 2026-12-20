import { Eyebrow, Panel } from "./ui/Panel";

const R = 42;
const CIRC = 2 * Math.PI * R;

/** Reality score (computed by code) as a ring, with a reason per criterion. */
type ScoreView = { total: number; criteria: { id: number; label: string; met: boolean; reason: string; supportingQuote: string | null }[] };

export function ScorePanel({ score }: { score: ScoreView }) {
  const max = score.criteria.length;
  return (
    <Panel className="animate-rise p-5">
      <div className="flex items-center gap-5">
        <div className="relative h-24 w-24 flex-none">
          <svg viewBox="0 0 96 96" className="h-24 w-24 -rotate-90" aria-hidden>
            <circle cx="48" cy="48" r={R} fill="none" stroke="var(--color-line)" strokeWidth="6" />
            <circle
              cx="48"
              cy="48"
              r={R}
              fill="none"
              stroke="var(--color-cream)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={`${(CIRC * score.total) / max} ${CIRC}`}
              className="transition-[stroke-dasharray] duration-700 ease-out"
            />
          </svg>
          <p className="absolute inset-0 flex items-center justify-center text-3xl font-semibold tabular-nums tracking-tight text-cream">
            {score.total}
            <span className="ml-0.5 self-center pt-2 text-sm font-normal text-muted">/{max}</span>
          </p>
        </div>
        <div className="min-w-0">
          <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-cream">Reality score</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">Counted by fixed rules, never by the AI. Only what the customer said or did earns a point.</p>
        </div>
      </div>
      <ul className="mt-5 border-t border-line">
        {score.criteria.map((c) => (
          <li key={c.id} className="flex gap-3 border-b border-line/60 py-3 last:border-b-0">
            <span
              className={`mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full text-[11px] font-bold ${c.met ? "bg-cream text-bg" : "border border-line-strong text-muted"}`}
              aria-hidden
            >
              {c.met ? "✓" : "–"}
            </span>
            <span className="text-sm leading-snug">
              <span className="font-medium text-cream">{c.label}</span>
              <span className="sr-only">{c.met ? " (met)" : " (not met)"}</span>
              <span className="mt-0.5 block text-[13px] text-muted">{c.reason}</span>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function NextBestActionPanel({ action }: { action: { text: string } }) {
  return (
    <div className="animate-rise rounded-2xl border border-cream/30 bg-gradient-to-b from-cream/[0.07] to-cream/[0.02] p-5">
      <Eyebrow className="text-cream">Next best action</Eyebrow>
      <p className="mt-2 text-lg font-medium leading-snug text-cream">{action.text}</p>
    </div>
  );
}
