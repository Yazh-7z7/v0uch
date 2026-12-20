# Task board: v0uch

Status: `TODO` · `IN PROGRESS (agent)` · `DONE` · `BLOCKED (reason)`. Numbering follows the spec's build plan.

## Step 0: Foundation
| ID | Task | Status |
|---|---|---|
| T0.1 | Inspect workspace | DONE (empty) |
| T0.2 | Read spec PDF fully; align all docs | DONE (rechecked 2026-12-20) |
| T0.3 | Verify providers | DONE via web search (live docs blocked) |
| T0.4 | User decisions: Q1 positive-interest rule ✔, Q3 agent "v0uch" spoken "Vouch" ✔, Whisper large-v3 ✔, harness on free tier with fewer runs ✔ | DONE |
| T0.5 | Go-ahead to build in the cloud session | DONE |

## Step 1: Voice loop (~1.5 h)
**T1.1 Scaffold.** Next.js App Router, TS strict, Tailwind v4, Zod v4, Vitest, ESLint, `server/config.ts`.
AC: lint/typecheck/test/build green; a missing key fails clearly at request time. — **DONE (committed)**

**T1.2 Recorder + end-of-speech.** MediaRecorder (webm/opus → mp4 fallback), Web Audio silence detector (opening ≥ 5 s speech then 2.5 s silence; answers 1.5 s), always-visible "Done" button, push-to-talk toggle, 120 s cap, permission/unsupported handling, typed fallback.
AC: the detector is unit-tested over synthetic amplitude frames; a 60 s story with pauses isn't cut on a real phone; manual stop works. — **DONE (committed)** except the real-phone check, which is pending (needs deployment, T2.5)

**T1.3 `/api/transcribe` + Whisper adapter.** Validation, extension mapping, audio never persisted, sttMs.
AC: EN/HI/Hinglish samples transcribed; empty → 422; oversize → 413; provider errors typed; mocked tests. — **DONE (committed)**, except the live EN/HI/Hinglish check, which is pending on the user's Mac

**T1.4 Debrief agent + speech out.** Zod schemas, prompt v1, DebriefService (budget, redundant drop, grounding, retries, read-back fallback), `/api/turn`, Groq LLM adapter, browser TTS (en-IN/hi-IN, "Vouch" pronunciation, iOS unlock, text fallback), mobile UI with status (Listening / Processing / Speaking / Your turn) and a "Question n of 5" counter, per-turn latency.
AC: unit tests for the 5-cap, post-final 409, "I don't know", malformed output; a full spoken debrief on a phone ending in a **two-sentence read-back** and a correction turn. — **DONE (committed)**: all unit ACs pass and the full loop runs end to end in a browser against a Groq stand-in. **Pending:** a real Groq conversation (user's Mac) and a real phone (T2.5).

## Step 2: Card (~1 h)
**T2.1 Scoring + NBA** (pure domain). AC: 32 combinations plus the golden spec example; NBA matches the spec example. — **DONE (committed)**. Also shown on the card preview (score, per-criterion reasons, NBA).
**T2.2 CardBuilder + `/api/card`** (extraction, grounding, follow-up draft). AC: E/I/U badges with quotes; ungrounded → Unknown. — **DONE (committed)**; real-model quality untested (needs the user's Mac).
**T2.3 Card UI + corrections.** Inline edits, score recompute, editable follow-up. AC: on a 360 px screen the score explanation and labels are readable. — **DONE (committed)** (360 px checked in emulation, not on a phone).
**T2.4 Exports.** JSON card, session log, WhatsApp/SMS/email links, copy. AC: round-trip and encoding tests; nothing is auto-opened or auto-sent. — **DONE (committed, deployed)**; real WhatsApp/SMS apps on phones untested (T2.5).
**T2.5 Deploy to Vercel.** AC: HTTPS URL; full debrief on Android Chrome and iOS Safari; Start→card time logged. — **IN PROGRESS (Antigravity)**: deployed at https://v0uch.vercel.app; F-005/F-006/F-007 fixed in T2.5; live re-run and phone runs pending (HANDOFF → Remaining work §1)

**T2.6 Web-first dark redesign** (user request). Token-based theme (black/dark brown/brown/cream), Geist fonts, landing with start panel, live interview with mic-driven voice visual + conversation log on wide screens, visit card with score ring, sticky score on desktop, restyled editors/exports/errors. AC: all existing flows and wording-based tests pass on phone and desktop; no overflow at 360 px; reduced motion respected. — **DONE (READY TO COMMIT)**

**T2.7 End-to-end navigation** (user request). Top nav (Debrief · Visits · How it works), journey bar Story → Questions → Review → Card → Send, confirm before leaving an unfinished debrief (links, Back, Start over, tab close), Finish visit → Done screen, on-device visit history (list with score/next action/date, read-only detail, share and download again, delete one, clear all), How it works page. AC: full cycle works on phone and desktop; nothing stored server-side; no audio or transcript turns in storage; corrupt storage never breaks the app; existing flows and tests still pass. — **DONE (READY TO COMMIT)**

## Step 3: Harness (~1.5 h)
**T3.1 Truth generator** (seeded). **T3.2 LLM rep simulator** with 5 personas and hidden disclosures. **T3.3 Runner** (same DebriefService/prompt; TPM/TPD-aware throttle; **resumable across days** by seed; daily token budget stop; `runs.jsonl`; `--seed`, `--replay`, `--resume`). **T3.4 Code scorer + report** (by persona, field, failure pattern with seeds; rule of three).
AC: `npm run harness -- --runs 200 --seed N --resume` stops cleanly at the daily budget and continues later without repeating seeds; report shows all 5 metrics against the pre-fixed criteria; every miss is listed with its seed in FAILURE_LOG. — TODO
Optional **T3.5** audio subset (synthetic speech + noise). — TODO (only if time allows)

## Step 4: Real-user test (~1 h)
**T4.1** Per REAL_USER_TEST.md: ≥ 1 (target 2) real reps, field check ≥ 80%, ≤ 3 min, video < 5 min, three questions. — TODO (needs a real field rep; deployment done)

## Step 5: Note (~0.5 h)
**T5.1** Complete `docs/NOTE.md`; final HANDOFF; RELEASE_CHECKLIST. — TODO
