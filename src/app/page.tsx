import { DebriefScreen } from "@/components/DebriefScreen";
import { Wordmark } from "@/components/Wordmark";

export default function HomePage() {
  return (
    <div className="bg-grid relative flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-line/60 bg-bg/80 backdrop-blur pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
          <div className="text-xl text-cream">
            <Wordmark />
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.14em] text-muted sm:inline">Evidence over optimism</span>
            <span className="rounded-full border border-line px-3 py-1.5 font-mono text-[11px] tracking-[0.08em] text-muted" title="English, Hindi or both">
              EN · हिं · MIX
            </span>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-8 sm:px-8 lg:pt-12">
        <DebriefScreen />
      </main>
    </div>
  );
}
