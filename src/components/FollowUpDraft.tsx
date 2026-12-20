import type { FollowUp } from "@/domain/followUp";

/** The follow-up draft. The rep reviews and sends it themselves; editing and share links arrive in T2.3–T2.4. */
export function FollowUpDraft({ followUp }: { followUp: FollowUp }) {
  return (
    <div className="rounded-xl border border-line bg-white px-4 py-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-semibold">Follow-up draft</h2>
        <span className="text-xs text-muted">{followUp.source === "template" ? "Simple draft (written by rules)" : "Draft"}</span>
      </div>
      <p className="mt-2 whitespace-pre-wrap rounded-lg bg-gray-50 p-3 text-sm">{followUp.text}</p>
      <p className="mt-2 text-xs text-muted">Nothing is sent automatically. Check it before you send it to the customer.</p>
    </div>
  );
}
