type Tone = "idle" | "live" | "busy" | "attention";

const TONES: Record<Tone, string> = {
  idle: "bg-gray-100 text-gray-700",
  live: "bg-red-50 text-red-700",
  busy: "bg-amber-50 text-amber-800",
  attention: "bg-orange-50 text-orange-800",
};

export function StatusPill({ label, tone }: { label: string; tone: Tone }) {
  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${TONES[tone]}`}
    >
      {tone === "live" && <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" aria-hidden />}
      {label}
    </span>
  );
}
