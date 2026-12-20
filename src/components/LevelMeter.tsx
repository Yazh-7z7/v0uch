/** Shows the rep that the mic hears them. Not decorative: it's the main "is it working?" signal. */
export function LevelMeter({ rms, isSpeech }: { rms: number; isSpeech: boolean }) {
  const width = Math.min(100, Math.round(Math.sqrt(rms) * 220));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200" aria-hidden>
      <div
        className={`h-full rounded-full transition-[width] duration-75 ${isSpeech ? "bg-brand" : "bg-gray-400"}`}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}
