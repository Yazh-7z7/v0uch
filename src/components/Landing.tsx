import type { ReactNode } from "react";
import type { StoredVisit } from "@/client/visitStore";
import { ScoreChip, visitDate, visitTitle } from "./VisitsPage";
import { MicIcon } from "./ui/icons";
import { Eyebrow } from "./ui/Panel";

const STEPS = [
  { n: "01", title: "Tell the story", body: "Say how the meeting went, in your own words. English, Hindi or both." },
  { n: "02", title: "Up to 5 questions", body: "v0uch asks only about gaps. “I don't know” is a fine answer." },
  { n: "03", title: "Evidence card", body: "Check the summary, correct anything, and send the follow-up yourself." },
];

/** First screen: what v0uch does, and one obvious way to start. */
export function Landing({ onStart, controls, recent = [] }: { onStart: () => void; controls: ReactNode; recent?: StoredVisit[] }) {
  return (
    <div className="grid flex-1 grid-cols-[minmax(0,1fr)] content-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:grid-rows-[auto_auto] lg:gap-x-16 lg:gap-y-8">
      <section className="flex animate-rise flex-col gap-5 lg:self-end">
        <Eyebrow className="text-cream">Evidence over optimism</Eyebrow>
        <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight text-cream sm:text-5xl lg:text-6xl">
          Debrief the meeting while it’s still fresh.
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-muted sm:text-lg">
          Talk for a minute. v0uch asks up to five questions, then separates what the customer actually said from what you hope is true.
        </p>
      </section>

      <section className="flex flex-col items-center gap-6 rounded-3xl border border-line bg-surface/60 px-6 py-8 sm:py-12 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
        <div className="relative flex h-52 w-52 items-center justify-center sm:h-56 sm:w-56">
          <span className="absolute inset-0 animate-ring rounded-full border border-cream/70" aria-hidden />
          <span className="absolute inset-0 animate-ring rounded-full border border-cream/70 [animation-delay:1.4s]" aria-hidden />
          <span className="absolute inset-5 rounded-full border border-line" aria-hidden />
          <button
            type="button"
            onClick={onStart}
            className="relative flex h-36 w-36 flex-col items-center justify-center gap-2 rounded-full bg-cream text-[15px] font-semibold text-bg shadow-[0_0_0_10px_rgb(221_215_194/0.06),0_24px_70px_-12px_rgb(221_215_194/0.35)] transition-[transform,background-color] duration-150 hover:bg-cream-hi active:scale-95"
          >
            <MicIcon />
            Start debrief
          </button>
        </div>
        <p className="text-center text-sm text-muted">Takes about two minutes. Works best somewhere quiet.</p>
        {controls}
      </section>

      <section className="flex min-w-0 flex-col gap-5 lg:self-start">
        <ol className="mt-2 grid overflow-hidden rounded-2xl border border-line bg-surface sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.n} className={`flex flex-col gap-1.5 p-4 ${i > 0 ? "border-t border-line sm:border-l sm:border-t-0" : ""}`}>
              <span className="font-mono text-[11px] text-tan">{s.n}</span>
              <span className="text-sm font-medium text-cream">{s.title}</span>
              <span className="text-[13px] leading-snug text-muted">{s.body}</span>
            </li>
          ))}
        </ol>
        <p className="flex max-w-xl items-start gap-2.5 text-[13px] leading-relaxed text-muted">
          <svg className="mt-0.5 h-4 w-4 flex-none text-tan" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
            <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
          </svg>
          Only your debrief is recorded, never the customer meeting. Audio is sent once for transcription and not stored. Nothing reaches the customer unless you send it.
        </p>
        {recent.length > 0 && (
          <div className="mt-2">
            <div className="flex items-baseline justify-between">
              <Eyebrow as="h2">Recent visits</Eyebrow>
              <a href="#/visits" className="text-xs text-muted underline underline-offset-4 hover:text-cream">
                See all
              </a>
            </div>
            <ul className="mt-3 flex flex-col gap-2">
              {recent.slice(0, 3).map((v) => (
                <li key={v.id}>
                  <a href={`#/visits/${v.id}`} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5 transition-colors hover:border-line-strong">
                    <ScoreChip total={v.card.realityScore.total} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-cream">{visitTitle(v)}</span>
                      <span className="block truncate text-xs text-muted">{v.card.nextBestAction.text}</span>
                    </span>
                    <span className="hidden flex-none font-mono text-[10px] text-muted sm:inline">{visitDate(v)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
