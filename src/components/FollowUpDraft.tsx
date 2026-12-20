import { FOLLOW_UP_MAX_CHARS, type FollowUp } from "@/domain/followUp";

/** The follow-up draft, editable. The rep reviews and sends it themselves (ExportPanel). */
export function FollowUpDraft({ followUp, onChange }: { followUp: FollowUp; onChange: (text: string) => void }) {
  const remaining = FOLLOW_UP_MAX_CHARS - followUp.text.length;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor="follow-up" className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-cream">
          Follow-up draft
        </label>
        <span className="text-xs text-muted">{followUp.editedByRep ? "Edited by you" : followUp.source === "template" ? "Simple draft (written by rules)" : "Draft"}</span>
      </div>
      <textarea
        id="follow-up"
        value={followUp.text}
        maxLength={FOLLOW_UP_MAX_CHARS}
        rows={6}
        onChange={(e) => onChange(e.target.value)}
        className="mt-3 w-full resize-y rounded-xl border border-line bg-bg p-3.5 text-[15px] leading-relaxed text-cream transition-colors focus:border-cream focus:outline-none"
      />
      <div className="mt-1.5 flex justify-between gap-3 text-xs text-muted">
        <span>Nothing is sent automatically. Check it before you send it.</span>
        <span className={`whitespace-nowrap font-mono ${remaining < 50 ? "text-impression" : ""}`}>{remaining} left</span>
      </div>
    </div>
  );
}
