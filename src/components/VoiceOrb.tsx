/**
 * Voice visual. Listening: bar heights follow the real microphone level (the main "is it hearing me?" signal).
 * Speaking: a steady animated wave. Thinking: low bars with a turning arc. Motion stops with reduced motion.
 */
export type OrbMode = "listening" | "speaking" | "thinking" | "idle";

const WEIGHTS = [0.35, 0.6, 0.85, 0.7, 1, 0.75, 0.5, 0.8, 0.4];

export function VoiceOrb({ mode, rms = 0, isSpeech = false }: { mode: OrbMode; rms?: number; isSpeech?: boolean }) {
  const level = Math.min(1, Math.sqrt(rms) * 2.2);
  const label =
    mode === "listening" ? (isSpeech ? "Hearing you" : "Listening, waiting for your voice") : mode === "speaking" ? "v0uch is speaking" : mode === "thinking" ? "Working on it" : "Ready";
  const barColor = mode === "listening" ? (isSpeech ? "bg-cream" : "bg-muted") : mode === "speaking" ? "bg-tan" : "bg-line-strong";
  const glow = mode === "listening" ? "bg-cream/15" : mode === "speaking" ? "bg-tan/20" : "bg-line/40";

  return (
    <div className="relative flex h-52 w-52 items-center justify-center sm:h-60 sm:w-60" role="img" aria-label={label}>
      <div className={`absolute inset-0 animate-breathe rounded-full blur-2xl ${glow}`} aria-hidden />
      <div className="absolute inset-6 rounded-full border border-line" aria-hidden />
      {mode === "thinking" && <div className="absolute inset-6 animate-spin rounded-full border-[1.5px] border-transparent border-t-cream [animation-duration:1.6s]" aria-hidden />}
      <div className="relative flex h-16 items-center gap-[5px]" aria-hidden>
        {WEIGHTS.map((w, i) => {
          const live = mode === "listening";
          const h = live ? 8 + Math.round(56 * w * level) : mode === "speaking" ? Math.round(64 * w) : 10;
          return (
            <span
              key={i}
              className={`w-[5px] rounded-full transition-[height,background-color] duration-100 ${barColor} ${mode === "speaking" ? "animate-bar" : ""}`}
              style={{ height: `${h}px`, animationDelay: `${(i % 5) * 0.12}s` }}
            />
          );
        })}
      </div>
    </div>
  );
}
