import { channelLabel, type StoredVisit } from "@/client/visitStore";
import { buttonClass } from "./ui/Button";
import { Eyebrow, Panel } from "./ui/Panel";

/** End of the cycle: the visit is saved, here is what happens next. */
export function DoneScreen({ visit, onNewDebrief }: { visit: StoredVisit; onNewDebrief: () => void }) {
  const { card } = visit;
  const who = [card.card.context.customerRef, card.card.context.product].filter(Boolean).join(" · ") || "This visit";
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-8 py-6 text-center">
      <div className="relative flex h-24 w-24 animate-rise items-center justify-center rounded-full border border-cream/60">
        <span className="absolute inset-0 animate-ring rounded-full border border-cream/50" aria-hidden />
        <svg className="h-10 w-10 text-cream" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </div>
      <div className="animate-rise">
        <Eyebrow>Visit complete</Eyebrow>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight text-cream sm:text-4xl">Debrief done.</h2>
        <p className="mt-3 text-muted">The card is saved on this device under Visits.</p>
      </div>

      <Panel className="w-full p-5 text-left">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate font-medium text-cream">{who}</p>
            <p className="mt-1 text-sm text-muted">{card.meta.questionsAsked} questions · {card.meta.debriefDurationMs ? `${Math.round(card.meta.debriefDurationMs / 1000)} s debrief` : "debrief"}</p>
          </div>
          <span className="flex-none font-mono text-2xl text-cream">
            {card.realityScore.total}
            <span className="text-base text-muted">/5</span>
          </span>
        </div>
        <div className="mt-4 border-t border-line pt-4">
          <Eyebrow>Next best action</Eyebrow>
          <p className="mt-1.5 text-[15px] leading-relaxed text-cream">{card.nextBestAction.text}</p>
        </div>
        <p className="mt-4 text-xs text-muted">
          {visit.usedVia.length ? visit.usedVia.map(channelLabel).join(" · ") : "Follow-up not sent from here yet. You can open it again from Visits."}
        </p>
      </Panel>

      <div className="grid w-full gap-2 sm:grid-cols-2">
        <button type="button" className={buttonClass("primary", "lg")} onClick={onNewDebrief}>
          Start next debrief
        </button>
        <a className={buttonClass("secondary", "lg")} href={`#/visits/${visit.id}`}>
          Open this card
        </a>
      </div>
      <a href="#/visits" className="text-sm text-muted underline underline-offset-4 hover:text-cream">
        See all visits
      </a>
    </div>
  );
}
