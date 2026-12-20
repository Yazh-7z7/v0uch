import { JOURNEY_STEPS } from "@/client/journey";

/** Five-step progress through one visit: Story → Questions → Review → Card → Send. */
export function JourneyBar({ current }: { current: number }) {
  return (
    <nav aria-label="Debrief progress">
      <ol className="grid grid-cols-5 gap-1.5">
        {JOURNEY_STEPS.map((step, i) => {
          const state = i < current ? "done" : i === current ? "current" : "todo";
          return (
            <li key={step} className="flex min-w-0 flex-col gap-1.5" aria-current={state === "current" ? "step" : undefined}>
              <span
                className={`h-1 rounded-full transition-colors duration-500 ${state === "todo" ? "bg-line" : state === "current" ? "bg-cream animate-breathe" : "bg-cream/70"}`}
                aria-hidden
              />
              <span
                className={`truncate font-mono text-[10px] uppercase tracking-[0.02em] sm:text-[11px] sm:tracking-[0.1em] ${state === "todo" ? "text-muted/70" : state === "current" ? "text-cream" : "text-soft"}`}
              >
                {state === "done" && <span className="hidden sm:inline">✓ </span>}
                {step}
                <span className="sr-only">{state === "done" ? " (done)" : state === "current" ? " (current step)" : ""}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
