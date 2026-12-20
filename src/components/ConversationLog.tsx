import type { Session } from "@/domain/session";
import { Eyebrow } from "./ui/Panel";

/** The whole conversation so far (wide screens): what v0uch asked and what it heard back. */
export function ConversationLog({ session }: { session: Session }) {
  return (
    <div className="flex flex-col gap-3">
      <Eyebrow as="h2">Conversation</Eyebrow>
      <ol className="flex flex-col gap-3">
        {session.turns.map((t, i) => (
          <li key={i} className="animate-rise">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">{t.role === "agent" ? "v0uch" : "You"}</p>
            <p className={`mt-1 text-sm leading-relaxed ${t.role === "agent" ? "text-cream" : "text-soft"}`}>{t.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
