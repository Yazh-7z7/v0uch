import type { Label } from "@/domain/visitCard";

/** Evidence / Impression / Unknown differ by fill, border style and symbol, not by colour alone. */
const STYLES: Record<Label, string> = {
  EVIDENCE: "bg-cream text-bg border border-cream",
  IMPRESSION: "border border-impression/60 text-impression",
  UNKNOWN: "border border-dashed border-line-strong text-muted",
};
const SYMBOL: Record<Label, string> = { EVIDENCE: "✓", IMPRESSION: "~", UNKNOWN: "?" };
const TEXT: Record<Label, string> = { EVIDENCE: "Evidence", IMPRESSION: "Impression", UNKNOWN: "Unknown" };

export function LabelBadge({ label }: { label: Label }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold ${STYLES[label]}`}>
      <span aria-hidden>{SYMBOL[label]}</span>
      {TEXT[label]}
    </span>
  );
}
