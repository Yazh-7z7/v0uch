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
- SMS: `sms:?&body=${encodeURIComponent(text)}` (spec names WhatsApp, SMS or email). No recipient is ever pre-filled.
- Email: `mailto:?body=${encodeURIComponent(text)}`
- A Copy button.

## JSON export (T2.4, `src/domain/visitCardExport.ts`)
`VisitCardExport` = `{ meta, card, flags, labels, realityScore, nextBestAction, followUp }`, validated with Zod before download.
- `meta`: `schemaVersion "1"`, `sessionId`, `createdAt`, `startedAt`, `debriefDurationMs` (Start → card shown; spec target ≤ 3 min), `questionsAsked`, `language`, `promptVersions`, `sttModel`, `llmModel`, `cardSource` (`builder` | `working`).
- `card`: the working-card shape above, **after the rep's corrections**. `flags` per field (`ungrounded`, `editedByRep`). `labels`: field → label summary.
- `realityScore`: `{ total, computedBy: "code", criteria[5] }`; `nextBestAction`: `{ text, targets, computedBy: "code" }`. Both recomputed from the exported card at export time.
- `followUp`: as edited by the rep, or `null`.
Filename: `v0uch-card-<date>-<8-char session id>.json` (no customer name).

## Session log (export)
`SessionLog` = `{ schemaVersion, sessionId, startedAt, finishedAt, language, promptVersions, containsAudio: false, turns[], latencySummary, card }`.
- `turns[]`: `{ index, role, kind (opening|question|readback|closing|answer), text, targetField, latency }`; latency keys: `recordMs`, `endOfSpeech` (`manual|silence|max-duration|typed`), `uploadAndSttMs`, `sttMs` (rep turns); `llmMs`, `ttsStartMs`, `totalMs` (agent replies; total = end of the rep's answer → v0uch starts replying).
- `latencySummary`: `{ turns, medianTotalMs, maxTotalMs, medianSttMs, medianLlmMs }`.
- `card`: the `VisitCardExport` at download time.
It never contains audio. Filename: `v0uch-session-log-<date>-<id>.json`.
