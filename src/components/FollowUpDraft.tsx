import { FOLLOW_UP_MAX_CHARS, type FollowUp } from "@/domain/followUp";

/** The follow-up draft, editable. The rep reviews and sends it themselves; share links arrive in T2.4. */
export function FollowUpDraft({ followUp, onChange }: { followUp: FollowUp; onChange: (text: string) => void }) {
  const remaining = FOLLOW_UP_MAX_CHARS - followUp.text.length;
  return (
    <div className="rounded-xl border border-line bg-white px-4 py-3">
      <div className="flex items-baseline justify-between">
        <label htmlFor="follow-up" className="text-base font-semibold">
          Follow-up draft
        </label>
        <span className="text-xs text-muted">
          {followUp.editedByRep ? "Edited by you" : followUp.source === "template" ? "Simple draft (written by rules)" : "Draft"}
        </span>
      </div>
      <textarea
        id="follow-up"
        value={followUp.text}
        maxLength={FOLLOW_UP_MAX_CHARS}
        rows={5}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full rounded-lg border border-line bg-gray-50 p-3 text-base"
      />
      <div className="mt-1 flex justify-between text-xs text-muted">
        <span>Nothing is sent automatically. Check it before you send it.</span>
        <span className={`whitespace-nowrap pl-2 ${remaining < 50 ? "text-impression" : ""}`}>{remaining} left</span>
      </div>
    </div>
  );
}
