# Test plan: v0uch

## 1. Checks (every feature)
`npm run lint` · `npm run typecheck` · `npm test` (Vitest) · `npm run build`

## 2. Unit tests (minimum)
| Area | Cases |
|---|---|
| Scoring | all 32 combinations; **golden spec example = 2/5** (or 3/5 per Q1); impressions and ungrounded never score; `agreed` counts, `rep` doesn't; `othersUnknown` blocks criterion 3; scoring module imports no LLM code |
| Labels and grounding | EVIDENCE without a quote → UNKNOWN; quote not in transcript → UNKNOWN + `ungrounded`; Devanagari and romanised Hindi; UNKNOWN with a value is rejected |
| Question budget | a model that always asks → exactly 5 questions then read-back; the budget is derived from turns, not a client counter |
| Finalised session | a turn after FINAL → 409, no LLM call |
| "I don't know" | EN / "pata nahi" / "yaad nahi" → UNKNOWN; field not re-asked |
| Redundant question | target field already EVIDENCE → question dropped |
| STT | empty, whitespace, missing field, non-JSON, 413, 429, 5xx → typed errors |
| LLM output | malformed or schema-violating → retry → read-back fallback |
| End-of-speech | silence detector: no stop before the minimum speech time; stops after the threshold; manual stop always works (pure function over amplitude frames) |
| Exports | JSON round-trips through Zod; WhatsApp/SMS/mailto encoding with Hindi, emoji, `&`, `#`, `?`, newlines |
| Session log | all turns, phases, latencies, `debriefDurationMs`; no audio |
| NBA | spec example → "send the comparison sheet today; ask for a call with both decision makers" |

Provider adapters are tested with a mocked `fetch`. Live calls are manual (they need a key and network access).

## 3. Crash-test harness (spec section "Crash-test harness")
- **Truth generator** (seeded PRNG, mulberry32): product, what the customer actually said, who proposed the date, decision makers, main objection, what the rep promised, **[added]** customer action. Sampled from Indian field-sales domains (insurance, banking, pharma, lending, real estate), using first or made-up names only.
- **Rep simulator:** an LLM plus persona (ADR-007). Its disclosures are hidden from the interviewer.
- **Interview:** text only, the same `DebriefService` and prompt as live, no access to the truth. The budget is enforced by the same code.
- **Scorer (plain code, no LLM):**
  - *Field accuracy* = matching fields ÷ all fields. Fields: product, interest (customer's words), dateProposedBy, decision makers, objection, rep promise. Match = normalised token overlap against the truth value and its aliases (threshold fixed before the first run), plus the correct label given the disclosures (e.g. a forgotten field must be UNKNOWN).
  - *Inflation catch rate* = inflated claims labelled **IMPRESSION** ÷ inflated claims (inflating persona). A secondary, separately reported metric: inflated claims where the interview elicited the true words.
  - *False accusation rate* = truthful claims labelled **IMPRESSION** ÷ truthful claims (honest persona). A secondary tone check reports any question containing accusatory phrases.
  - *Question budget:* ≤ 5 in every run.
  - *Fabrication:* card facts (tokens of values and quotes) found in neither the truth nor the transcript = 0.
- **Report:** `harness/out/<timestamp>/report.md` + `runs.jsonl`. Tables by persona and by field, failures grouped by pattern, each with its seed. Zero failures in N → "< 3/N at 95% confidence". The pass criteria above are fixed now, **before the first run**.
- **Stated limits (spec):** text only, so STT errors aren't tested; simulated reps lie less cleverly than real ones. Optional: an audio subset (synthetic speech plus background noise) if time allows.

## 4. Device / manual
| Check | Devices |
|---|---|
| Mic permission grant/deny/re-grant | Android Chrome, iOS Safari |
| End-of-speech doesn't cut a 60 s story with natural pauses; manual Done works | both |
| Hindi, Hinglish and "1.25 lakh"-style numbers transcribed, and the read-back catches errors | ≥ 1 |
| TTS voice (en-IN/hi-IN) with text fallback; "Vouch" pronounced correctly | both |
| Network drop mid-turn → recoverable | 1 |
| WhatsApp/SMS/email links open with the right text | Android + iOS |
| Start → card ≤ 3 min in a normal debrief | both |

## 5. Results log
| Date | Scope | Result | Notes |
|---|---|---|---|
| 2026-12-20 | planning only | N/A | no code yet |
| 2026-12-20 | T1.1 scaffold | ✅ lint 0 problems · typecheck clean · 5/5 tests · build OK | Also verified: domain-boundary lint rule rejects a provider import; `/api/health` → 500 `CONFIG_INVALID` without a key, 200 with one; key name absent from the client bundle; page has no horizontal scroll at 412 px (Pixel 7 emulation). Not a real device. |
| 2026-12-20 | T1.2 recorder | ✅ lint · typecheck · 45/45 tests · build | Unit: detector (story with 2 s pauses over 72 s not cut; stop 2.5 s ±50 ms after speech; no stop before 5 s of speech; waits indefinitely with no speech; max duration; 1.5 s answer stop; cough blip ignored; steady noise ignored; speech over noise detected), format negotiation, error mapping, reducer. **Browser E2E (headless Chromium, fake mic playing a generated 'speech' WAV, emulated Pixel 7):** auto-stop rode through a 1.5 s mid-story pause and stopped ~2 s after speech ended (0:11 recording, .webm); push-to-talk stayed listening 12 s until Done; immediate Done → 'That was too short'; NotAllowedError → 'Microphone access is blocked'; no MediaRecorder → 'This browser can't record audio'; Type instead → textarea. **Not tested: real phones, real voices, outdoor noise, iOS Safari (mp4 path).** |
| 2026-12-20 | T1.3 speech-to-text | ✅ lint · typecheck · 70/70 tests · build | Unit: Whisper adapter (request shape, retry/backoff, auth, 4xx, timeout, network, bad JSON), silence filter, upload validation, route error mapping, client upload. **Browser E2E against a local Groq stand-in:** real recording → transcript; silence hallucination rejected; 429 → retry → friendly error → Try again succeeds. **Not tested: real Groq Whisper (blocked in the cloud session), Hindi/Hinglish accuracy.** |
| 2026-12-20 | T1.4 debrief agent + speech out | ✅ lint · typecheck · 126/126 tests (20 files) · build | Unit: grounding (verbatim, punctuation/case, Devanagari, dropped filler, invented content rejected, whole words only), budget (max 5 even if configured higher), template read-back, DebriefService with a fake LLM (always-ask model → exactly 5 questions then read-back; tampered phase can't buy questions; "I don't know" → no re-ask; EVIDENCE field never re-asked; ungrounded quote → UNKNOWN + flag; correction → FINAL, not counted; turn after FINAL refused without a model call; malformed → retry → template read-back; rate limit surfaced, caller session untouched), Groq chat adapter (strict json_schema request, `json_validate_failed` retried, ordinary 400 not retried, truncated/empty/invalid JSON, 401), strict-schema conversion (every object closed, all properties required, < 8 KB), `/api/turn` (200/400/409/413/503), TTS voice choice and sentence splitting, latency bookkeeping. **Browser E2E (headless Chromium, fake mic, Pixel 7 emulation, local Groq stand-in for STT + chat):** spoken opening → 5 questions ("Question n of 5") → code-forced read-back → correction → closing → card preview; a fabricated EVIDENCE quote was downgraded to Unknown and flagged; timings table filled for all 7 turns; typed answer + malformed model output → template read-back; STT 429 → error → Try again → continued; server unreachable → new "Couldn't reach the v0uch server" message. **Not tested: real gpt-oss-20b behaviour (question quality, Hinglish replies, schema compliance), real TTS voices (headless has none, so the 1.5 s no-voice fallback fired every turn), real phones/iOS.** |
| 2026-12-20 | T2.1 scoring + NBA | ✅ lint · typecheck · 170/170 tests (22 files) · build | All 32 criterion combinations (each with a near-miss when off: hedge quote, rep-proposed date, othersUnknown, Impression objection, Unknown action) → exact per-criterion result and total; every reason starts "Met:"/"Not met:". Golden spec card → exactly 2/5 (criteria 3 + 4) and NBA "Send a comparison sheet today; ask for a call with both decision makers." Rules: Impression/Unknown never score; ungrounded flag never scores; agreed date counts, unclear proposer or missing date doesn't; negative interest ≠ interest; NBA priority 2→3→4→1→5; unknown promise never invented; scoring/NBA import only domain files. **Browser E2E:** card preview shows 1/5 with a reason per line and NBA "Ask Priya to pick a specific time for the next conversation." |
| 2026-12-20 | T2.2 final card + follow-up | ✅ lint · typecheck · 184/184 tests (25 files) · build | Unit: follow-up checks (placeholder, empty, too long, unbacked "agreed"/"pakka hua" rejected; backed agreement allowed); template uses only Evidence + promise (spec card → no "Friday", since that date was the rep's), first name, Hinglish, length cap; CardBuilder with a fake LLM (model draft kept; invented quote → Unknown, never scores; "we agreed to go ahead" draft → template; two malformed outputs → interview card + template; unfinished debrief refused; rate limit surfaced); card-builder schema strict-compatible; `/api/card` 200/400/409. **Browser E2E (Groq stand-in):** final pass requested once per finished debrief with the strict schema; card shows "from the interview" until it returns; follow-up draft shown with "Nothing is sent automatically"; NBA now leads with the promise. **Not tested: real-model extraction and draft quality, Hindi drafts.** |
| 2026-12-20 | T2.3 card edits | ✅ lint · typecheck · 196/196 tests (26 files) · build | Unit (`cardEdits`): correcting the spec card's date to "agreed" + Evidence → 2/5 → 3/5 and NBA moves on; empty value or Unknown → field cleared; label-only change keeps the quote; no-change save adds no flag; ungrounded → editedByRep; interest signal dropped with the quote, hedge never scores; no date → no proposer; trimming and 600-char cap; list splitting; every field round-trips unchanged; context edits. **Browser E2E:** Edit "Next step" → Evidence, "Friday 11 am", proposed by the customer → score 1/5 → 2/5, row shows "Edited by you after the debrief"; follow-up edited → "Edited by you", character count; no horizontal overflow at 360 px. **Not tested on a real phone.** |
| 2026-12-20 | T2.4 exports + share links + session log | ✅ lint · typecheck · 206/206 tests (28 files) · build | Unit: export embeds code score (spec card 2/5) and NBA, labels, meta (duration Start → card, questions, prompt versions, models); JSON round-trip through the Zod schema; rep edits travel as flags and change the score; Unknown has no placeholders; session log has every turn with latency, median/max summary, `containsAudio: false`, no blob/base64; filenames carry date + short id only. Share links: Hindi, emoji, ₹, &, #, ?, %, = and new lines survive encoding for WhatsApp, SMS and email; no recipient pre-filled; `/api/card` returns models + prompt versions. **Browser E2E:** WhatsApp href decodes to the edited draft exactly; card JSON downloaded (score 2, computedBy code, nextStep editedByRep, follow-up editedByRep, duration 86 s, 5 questions); session log downloaded (15 turns, no audio, latency summary). **Not tested: tapping the links on a real phone (WhatsApp/Messages/Mail apps).** |
