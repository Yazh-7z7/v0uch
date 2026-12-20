/** Where the rep is in the debrief cycle: Story → Questions → Review → Card → Send. */
import type { Phase } from "@/domain/session";

export const JOURNEY_STEPS = ["Story", "Questions", "Review", "Card", "Send"] as const;

/** Index of the current step (0–4), or 5 when the visit is finished (all steps complete). */
export function journeyStep(phase: Phase, opts: { cardShown: boolean; used: boolean; finished: boolean }): number {
  if (opts.finished) return 5;
  if (opts.cardShown) return opts.used ? 4 : 3;
  switch (phase) {
    case "opening":
      return 0;
    case "questioning":
      return 1;
    default:
      return 2;
  }
}
