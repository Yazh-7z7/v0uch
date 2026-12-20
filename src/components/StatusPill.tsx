type Tone = "idle" | "live" | "busy" | "attention";

const TONES: Record<Tone, string> = {
  idle: "border-line text-muted",
  live: "border-cream/40 bg-cream/5 text-cream",
  busy: "border-line bg-surface text-soft",
  attention: "border-danger/40 bg-danger/5 text-danger",
};
const DOT: Record<Tone, string> = { idle: "bg-muted", live: "bg-cream animate-pulse", busy: "bg-tan", attention: "bg-danger" };

export function StatusPill({ label, tone }: { label: string; tone: Tone }) {
  return (
    <span role="status" aria-live="polite" className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${TONES[tone]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${DOT[tone]}`} aria-hidden />
      {label}
    </span>
  );
}
