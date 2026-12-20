import { CRITERION_LABELS } from "@/domain/scoring";
import { LabelBadge } from "./LabelBadge";
import { MicIcon } from "./ui/icons";
import { Eyebrow, Panel } from "./ui/Panel";

const CYCLE = [
  { step: "Story", body: "Right after the meeting, tap Start and tell v0uch how it went. 30–60 seconds, in English, Hindi or both. It doesn't interrupt." },
  { step: "Questions", body: "Up to five short questions, one at a time, only about what's missing or vague. “I don't know” is a fine answer." },
  { step: "Review", body: "v0uch reads back what it understood in two sentences. Correct anything it got wrong." },
  { step: "Card", body: "Each line is marked Evidence, Impression or Unknown, with your own words beside it. Edit any line; the score updates." },
  { step: "Send", body: "Check the follow-up draft and open it in WhatsApp, SMS or email. You pick the contact and press send yourself." },
];

const LABELS = [
  { label: "EVIDENCE" as const, body: "Something the customer said or did, as you reported it. “She said the premium feels high.”" },
  { label: "IMPRESSION" as const, body: "Your read of the meeting. “She loved it” stays here until there are customer words behind it." },
  { label: "UNKNOWN" as const, body: "Not established yet. That's useful too: it tells you what to find out next." },
];

/** What v0uch does and the rules behind the card, for reps and managers. */
export function HowItWorks({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex flex-col gap-12">
      <header className="max-w-3xl animate-rise">
        <Eyebrow className="text-cream">How it works</Eyebrow>
        <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight text-cream sm:text-5xl">Two minutes of talking. One honest visit card.</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted">
          Field meetings aren&apos;t recorded, so managers rely on the rep&apos;s memory, and memory is optimistic. v0uch interviews you like a good sales manager
          would: warm, curious, and politely sceptical of vague claims.
        </p>
      </header>

      <section aria-labelledby="cycle">
        <Eyebrow as="h2" id="cycle">
          The cycle
        </Eyebrow>
        <ol className="mt-4 grid gap-3 md:grid-cols-5">
          {CYCLE.map((c, i) => (
            <li key={c.step} className="rounded-2xl border border-line bg-surface p-5">
              <span className="font-mono text-[11px] text-tan">0{i + 1}</span>
              <p className="mt-2 font-medium text-cream">{c.step}</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{c.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="labels">
          <Eyebrow as="h2" id="labels">
            Three labels
          </Eyebrow>
          <Panel className="mt-4 divide-y divide-line">
            {LABELS.map((l) => (
              <div key={l.label} className="flex flex-col gap-2 p-5">
                <span className="self-start">
                  <LabelBadge label={l.label} />
                </span>
                <p className="text-sm leading-relaxed text-soft">{l.body}</p>
              </div>
            ))}
          </Panel>
        </section>

        <section aria-labelledby="score">
          <Eyebrow as="h2" id="score">
            Reality score, 0–5
          </Eyebrow>
          <Panel className="mt-4 p-5">
            <p className="text-sm leading-relaxed text-muted">One point each, counted by code from Evidence only. The AI never sets the number.</p>
            <ol className="mt-4 flex flex-col gap-3">
              {Object.entries(CRITERION_LABELS).map(([id, label]) => (
                <li key={id} className="flex items-center gap-3 text-sm text-cream">
                  <span className="flex h-7 w-7 flex-none items-center justify-center rounded-lg border border-line font-mono text-xs text-tan">{id}</span>
                  {label}
                </li>
              ))}
            </ol>
          </Panel>
        </section>
      </div>

      <section className="grid gap-6 rounded-3xl border border-line bg-surface/60 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div>
          <Eyebrow as="h2">Privacy</Eyebrow>
          <ul className="mt-3 flex flex-col gap-2 text-sm leading-relaxed text-soft">
            <li>Only your debrief is recorded, never the customer meeting.</li>
            <li>Audio is sent once for transcription and not stored.</li>
            <li>Visit cards stay in this browser. Nothing reaches the customer unless you send it.</li>
          </ul>
        </div>
        <button
          type="button"
          onClick={onStart}
          className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-cream px-6 font-semibold text-bg transition-colors hover:bg-cream-hi"
        >
          <MicIcon />
          Try a debrief
        </button>
      </section>
    </div>
  );
}
