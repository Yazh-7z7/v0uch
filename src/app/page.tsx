export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]">
      <header className="flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">v0uch</h1>
        <p className="text-sm text-muted">Evidence over optimism.</p>
      </header>

      <section className="mt-10 space-y-3">
        <p className="text-lg leading-snug">
          Debrief your customer meeting in two minutes. Speak in English, Hindi or both.
        </p>
        <p className="text-sm text-muted">
          v0uch asks a few questions, then gives you a visit card that separates what the customer said from your
          read of it, plus a follow-up message you send yourself.
        </p>
      </section>

      <p className="mt-auto rounded-lg border border-line bg-white p-4 text-sm text-muted">
        Voice debrief is being built. This screen is the app shell (T1.1).
      </p>
    </main>
  );
}
