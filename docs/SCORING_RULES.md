# Reality score rules: v0uch

Spec: *"Reality score (0–5, computed by code, not the LLM). One point each for: interest stated in the customer's own words; a date the customer proposed or agreed to; every decision maker identified; the main objection known; a concrete action by the customer, such as sharing documents or asking for a quote. Keeping the score rule-based makes it explainable and testable."*

Implemented in `src/domain/scoring.ts` as a pure function `scoreCard(card): RealityScore`. It has no imports from `providers/`, `application/` or any LLM module (checked by an import-boundary test). The LLM extracts facts; only this code decides points.

**Qualifying field:** `label === "EVIDENCE"` and not flagged `ungrounded`.

| # | Criterion (spec) | Point iff |
|---|---|---|
| 1 | Interest stated in the customer's own words | `interest` qualifying **and** `interest.signal === "positive"` (ADR-013, accepted) |
| 2 | A date the customer proposed or agreed to | `nextStep` qualifying, `nextStep.date` non-null, and `nextStep.dateProposedBy ∈ {customer, agreed}` |
| 3 | Every decision maker identified | `decisionMakers` qualifying with ≥ 1 person **and** `decisionMakers.othersUnknown === false` |
| 4 | The main objection known | `objection` qualifying (includes the customer explicitly saying they have no concerns) |
| 5 | A concrete action by the customer | `customerActions` qualifying with ≥ 1 action |

```ts
interface RealityScore {
  total: 0 | 1 | 2 | 3 | 4 | 5;
  criteria: { id: 1|2|3|4|5; label: string; met: boolean; reason: string; supportingQuote: string | null }[];
}
```
`reason` is written by code, e.g. "Not met: the rep proposed the date; the customer's agreement wasn't reported."

## Golden test: the spec's example card
| Field | Label | Criterion |
|---|---|---|
| Interest "The premium feels high. I'll discuss it with my spouse and get back to you." (signal: neutral_or_hedge) | Evidence | 1 ✗ |
| Next step: call Friday, rep proposed | Impression | 2 ✗ |
| Decision makers: customer and spouse | Evidence | 3 ✓ |
| Objection: price vs existing policy | Evidence | 4 ✓ |
| Customer actions: none | Unknown | 5 ✗ |
| **Total** | | **2/5** (matches the spec) |

The literal alternative (3/5) was rejected by the user on 2026-12-20.

## Edge cases
- Rep inline edit: the label is kept unless the rep changes it; the field is flagged `editedByRep`; the score is recomputed. Emptying a field makes it UNKNOWN.
- "I don't know who else decides" → `othersUnknown: true` → criterion 3 ✗ even if one person is named.
- A date the rep proposed that the customer explicitly accepted ("she said Friday works") → `agreed` → ✓.

## Next best action (ADR-010)
`Deliver: {repPromise} today` (if there is a promise), followed by the first unmet criterion in order 2 → 3 → 4 → 1 → 5:
- 2 → "Ask {customer} to pick a specific time for the next conversation."
- 3 → "Ask who else is involved, and request a call with all decision makers." (If people are known: "ask for a call with both/all decision makers.")
- 4 → "Ask what would stop them going ahead."
- 1 → "Ask what specifically appeals to them about {product}."
- 5 → "Ask for one concrete step: documents or a quote request."

The spec example produces: "Deliver: send a comparison sheet today. Ask for a call with both decision makers." ✓
