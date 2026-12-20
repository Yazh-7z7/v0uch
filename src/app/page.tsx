import { RecorderCheck } from "@/components/RecorderCheck";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]">
      <header className="flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">v0uch</h1>
        <p className="text-sm text-muted">Evidence over optimism.</p>
      </header>

      <p className="mt-6 text-lg leading-snug">
        Debrief your customer meeting in two minutes. Speak in English, Hindi or both.
      </p>

      <RecorderCheck />
    </main>
  );
}
