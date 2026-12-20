# Visit card schema: v0uch

The single source of truth is the Zod schema in `src/domain/visitCard.ts`. The LLM's JSON Schema is generated from it with `z.toJSONSchema`. Fields follow the spec's card table, labelled **per field**, as in the spec. **[added]** marks additions with a reason.

## Common
```ts
type Label = "EVIDENCE" | "IMPRESSION" | "UNKNOWN";
interface Labelled {
  label: Label;
  sourceQuote: string | null;  // verbatim from the rep's transcript; required for EVIDENCE
  sourceTurn: number | null;   // index into session.turns
  flags: ("ungrounded" | "editedByRep")[];
}
```
Invariants (Zod refinements + `domain/grounding`):
- `UNKNOWN` ⇒ value fields are `null`/empty. No "N/A" or "unknown" placeholder strings.
- `EVIDENCE` ⇒ `sourceQuote` is non-empty and found in the transcript, otherwise it's downgraded to UNKNOWN + `ungrounded`.
- EVIDENCE means *the customer said or did something specific* (spec). The rep's own statement about their own promise counts as EVIDENCE for `repPromise` only.

## VisitCard
| Field (spec) | Shape | Labelled? |
|---|---|---|
| Customer and context | `context: { customerRef: string\|null; product: string\|null; setting: string\|null }` | No (spec "—"), but values must be grounded or null |
| Interest, in the customer's words | `interest: Labelled & { quote: string\|null; signal: "positive"\|"neutral_or_hedge"\|"negative"\|null }` | Yes |
| Next step and date | `nextStep: Labelled & { action: string\|null; date: string\|null; dateProposedBy: "customer"\|"rep"\|"agreed"\|null }` | Yes |
| Decision makers | `decisionMakers: Labelled & { people: string[]; othersUnknown: boolean }` | Yes |
| Main objection | `objection: Labelled & { text: string\|null }` | Yes |
| What the rep promised | `repPromise: Labelled & { text: string\|null }` | Yes |
| **[added]** Customer actions (needed for criterion 5) | `customerActions: Labelled & { actions: string[] }` | Yes |
| Reality score | `realityScore: RealityScore` (code) | "Computed" |
| Next best action | `nextBestAction: { text: string }` (code, ADR-010) | No |
| Follow-up draft | `followUp: { text: string; language: "en"\|"hi"\|"hinglish"; source: "model"\|"template"; editedByRep: boolean }` (`src/domain/followUp.ts`) | No |
| **[added]** meta | `{ schemaVersion: "1"; promptVersion; sttModel; llmModel; questionsAsked; debriefDurationMs; createdAt }` | No |

`dateProposedBy: "agreed"` = the rep proposed and the customer explicitly accepted. That counts for criterion 2 ("proposed or agreed to").

## Share links (the rep sends; nothing is automatic)
- WhatsApp: `https://wa.me/?text=${encodeURIComponent(text)}`
- SMS: `sms:?&body=${encodeURIComponent(text)}` (cheap to add; spec names WhatsApp, SMS or email)
- Email: `mailto:?body=${encodeURIComponent(text)}`
- A Copy button.

## Session log (export)
```ts
interface SessionLog {
  sessionId: string; startedAt: string; finishedAt: string | null; promptVersion: string;
  turns: { index: number; role: "agent" | "rep"; phase: Phase; text: string; language?: string;
           latency?: { recordMs?: number; endOfSpeech?: "auto" | "manual"; uploadAndSttMs?: number; sttMs?: number;
                       llmMs?: number; ttsStartMs?: number; totalMs?: number } }[];
  card: VisitCard | null;
}
```
It never contains audio. `debriefDurationMs` (Start → card shown) checks the spec's ≤ 3-minute target.
