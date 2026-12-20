import type { Label } from "@/domain/visitCard";

const STYLES: Record<Label, string> = {
  EVIDENCE: "bg-emerald-50 text-evidence ring-emerald-200",
  IMPRESSION: "bg-amber-50 text-impression ring-amber-200",
  UNKNOWN: "bg-gray-100 text-unknown ring-gray-200",
};

const TEXT: Record<Label, string> = { EVIDENCE: "Evidence", IMPRESSION: "Impression", UNKNOWN: "Unknown" };

export function LabelBadge({ label }: { label: Label }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${STYLES[label]}`}>{TEXT[label]}</span>;
}
