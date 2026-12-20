/** "Question n of 5" with five segments. The cap itself is enforced on the server; this only shows it. */
export function QuestionProgress({ asked, max }: { asked: number; max: number }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
        <span>{asked === 0 ? "Your story first" : `Question ${Math.min(asked, max)} of ${max}`}</span>
        <span>{Math.max(0, max - asked)} left at most</span>
      </div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${max}, minmax(0, 1fr))` }} aria-hidden>
        {Array.from({ length: max }, (_, i) => (
          <span key={i} className={`h-[3px] rounded-full transition-colors duration-300 ${i < asked ? "bg-cream" : "bg-line"}`} />
        ))}
      </div>
    </div>
  );
}
