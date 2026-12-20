# Failure log: v0uch

Every observed failure from development, the harness, devices and real users. Real-user problems are logged the same day, word for word (spec). Never delete entries; mark them resolved.

| ID | Date | Source | Seed / session | What happened | Expected | Root cause | Fix / status |
|---|---|---|---|---|---|---|---|
| F-001 | 2026-12-20 | dev | N/A | `console.groq.com` and `api.groq.com` unreachable from the cloud session | Live docs + API verification | Network allowlist | Open: verified via web search; re-verify on the local machine before T1.3 |
| F-002 | 2026-12-20 | dev | N/A | Spec PDF missing at first planning pass | PDF read before planning | Not yet uploaded | **Resolved**: uploaded and stored in `docs/spec/`; all docs rechecked |
| F-003 | 2026-12-20 | spec review | N/A | The spec's example card shows 2/5, but the five criteria applied literally give 3/5 | Consistent example | Ambiguous criterion 1 | **Resolved**: user chose the positive-interest rule (ADR-013) |
| F-004 | 2026-12-20 | user (Mac, T1.3) | N/A | After a 0:10 recording: "Couldn't transcribe that — No connection. Check your signal and try again." | Transcript shown | Browser fetch to `/api/transcribe` threw (no reply from the local server: stopped, crashed, or stale tab). Diagnostics requested from the user | Message fixed in T1.4 ("Couldn't reach the v0uch server…"). **Root cause open** until the user sends terminal/curl output |
| F-005 | 2026-12-20 | live (Vercel, real gpt-oss-20b, typed answers) | N/A | "She loved the plan" was labelled interest **EVIDENCE** with that quote | Impression: enthusiasm with no customer words | Prompt allowed the rep's paraphrase as the customer's words; grounding only checks the quote exists | **Fixed (T2.5):** prompts v2 spell out that enthusiasm is IMPRESSION; code guard `enforceCustomerWords` downgrades interest EVIDENCE whose quote doesn't report the customer speaking/acting to IMPRESSION + flag `notCustomerWords` (ADR-023) |
| F-006 | 2026-12-20 | live | N/A | After 2 questions the model re-asked about an already-asked field; code dropped it and went straight to the read-back, so the date was never asked | Up to 5 questions while gaps remain | Redundant-question rule ended the interview instead of choosing another question | **Fixed (T2.5):** a redundant question is replaced by a fixed, language-matched question about the next open field (`questionBank.ts`); read-back only when nothing is left (ADR-023) |
| F-007 | 2026-12-20 | live | N/A | Closing turn took 8 s; `/api/card` then returned 503 `PROVIDER_RATE_LIMITED` after 16 s | Card appears | Groq free tier: 8K tokens/min for gpt-oss-20b, and the reserved `max_completion_tokens` (4096) counts against it, so 2–3 calls a minute exhaust it | **Mitigated (T2.5):** `LLM_MAX_COMPLETION_TOKENS` 4096 → 1500; 429 waits honour `retry-after` up to 20 s, fail fast with a clear "try again in N min" beyond that; the card call auto-retries once after 15 s. **Still fragile on the free tier**: Developer tier recommended for live use (ADR-024) |

## Harness failure table
No runs yet. Format: pattern · persona · field · count · example seeds · fix.
