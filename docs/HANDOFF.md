# HANDOFF: v0uch

_Last updated: 2026-12-20 by Claude Code (cloud), after T1.3 Speech-to-text_

## Current owner
**Claude Code (cloud)**.

## Working mode
- **Claude Code (cloud session)** plans and writes code, marks features READY TO COMMIT here, and sends the full folder bundle (`v0uch.tar.gz`, without `node_modules` and `.next`).
- The **user** applies each bundle to their local `v0uch/` folder with **one command**, and manages it with **Antigravity**, which reviews, commits and pushes.

### How to apply a change pack (from T1.3 onward)
1. Unzip `v0uch-<ticket>-changes.zip` **into** the `v0uch/` folder, overwriting when asked. It contains only new and changed files, with their folder paths.
2. Delete any files the change list marks **DELETE**.
3. `npm install` (only if `package.json` changed), then `npm run check`.
4. Ask Antigravity to commit the READY TO COMMIT items below, push, and record the hash in `docs/COMMITS.md`.

`scripts/apply-bundle.mjs` (full-folder bundles) still works, but is no longer the normal path.

### Rules that prevent confusion
1. One change pack = one feature = one commit.
2. Don't edit files locally between packs. If you or Antigravity change something, send Claude the changed files first.
3. Antigravity writes commit hashes **only** in `docs/COMMITS.md`, never in this file, so Claude's updates never overwrite them.
4. If lost: `git status` shows what's different; `git checkout .` returns to the last commit.

## Commit queue
| Feature | State | Proposed commit message |
|---|---|---|
| Step 0 docs, T1.1 scaffold, T1.2 recorder | Committed by the user/Antigravity on 2026-12-20 (hash in `docs/COMMITS.md`) | (done) |
| T1.3 Speech-to-text + change-pack workflow | **READY TO COMMIT** | `feat(stt): transcribe debrief audio with Groq Whisper via /api/transcribe` |

## Delivery log
| Delivery | Contains |
|---|---|
| `v0uch-T1.1.tar.gz` (full folder) | Step 0 docs + spec, T1.1 scaffold, `scripts/apply-bundle.mjs` |
| `v0uch-T1.2.tar.gz` (full folder) | + T1.2 recorder |
| `v0uch-T1.3-changes.zip` (change pack) | T1.3 speech-to-text, change-pack workflow docs, `docs/COMMITS.md` (created once, then Antigravity's) |

## Review notes (Antigravity → Claude)
None yet.

## Status
Step 0, T1.1, T1.2 and **T1.3 are done.** The home screen is a mic + transcription check: Start → record (auto end-of-speech / Done / push-to-talk) → upload → Groq Whisper → "What I heard" with language and timings (`sttMs`, `uploadAndSttMs`). There's no interview agent yet (T1.4).

## Decisions made by the user (2026-12-20)
- Score criterion 1 needs **positive interest** in the customer's words (ADR-013); the spec example = 2/5.
- The agent is **v0uch**, spoken "Vouch" (ADR-012).
- STT default **whisper-large-v3** (ADR-005).
- Harness on the **Groq free tier**, fewer than ~200 runs, accumulated across days, honest N reported (ADR-015).

## Key decisions
ADR-002 VAD + manual stop · ADR-003 fetch adapters behind ports · ADR-004 no DB · ADR-007 LLM simulator · ADR-008/009 evidence-only scoring + grounding · ADR-010 rule-based NBA · ADR-013 positive-interest rule · ADR-014 build order · ADR-015 free-tier harness · ADR-016 TypeScript ~6.0 pin.

## Files added/changed in T1.3
ADD: `src/application/{errors.ts,transcribeTurn.ts}`, `src/providers/groq/{http.ts,GroqWhisperSTT.ts}`, `src/server/{audioUpload.ts,providers.ts,httpErrors.ts}`, `src/app/api/transcribe/route.ts`, `src/client/transcribeClient.ts`, `src/components/TranscriptPanel.tsx`, 5 test files under `tests/{providers,application,server,app,client}/`, `docs/COMMITS.md`.
REPLACE: `src/application/ports.ts`, `src/server/config.ts`, `src/client/useRecorder.ts`, `src/components/RecorderCheck.tsx`, `.env.example`, `AGENTS.md`, `CLAUDE.md`, docs.

## Tests executed (T1.3), actual results
- `npm run check`: lint 0 problems · typecheck clean · **70/70 tests** (10 files) · build OK.
- Unit (simulated Groq responses): exact request shape; language hint only when configured; 429 → retry honouring retry-after → success; repeated 5xx → `unavailable`; 401 → `auth`, no retry; 400 → reason surfaced; timeout and network errors; non-JSON and schema-violating replies. Upload validation (400/413/415/422). Silence filter. Route error mapping (no internal details leaked). Client upload.
- **End to end in the browser against a local Groq stand-in** (`GROQ_BASE_URL=http://localhost:3199`): the real recording was uploaded as `debrief.webm` (186 KB) with `whisper-large-v3`, `verbose_json`, auto language and a Bearer key. Transcript shown; silence hallucination ("Thank you.", no_speech_prob 0.95) rejected with a friendly message; 429 retried once, then "service is busy"; "Try again" re-sent the same audio and succeeded.
- **Not tested: a real Groq call** (`api.groq.com` is blocked in the cloud session). First live test on the user's Mac.
- A test-code bug was found and fixed: `beforeEach(() => mock.mockReset())` returned the mock, which Vitest runs as a cleanup hook. Use braces.

## Live check for the user (T1.3)
1. `.env.local` contains `GROQ_API_KEY=...` (console.groq.com → API Keys).
2. `npm run dev` → http://localhost:3000 → Start → speak English, then Hindi, then Hinglish.
3. "What I heard" should match what you said. Note transcription time and anything garbled (names, numbers like "1.25 lakh") in FAILURE_LOG.md.

## Files added in T1.1
`package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs` (incl. layer-boundary rules), `vitest.config.mts`, `src/app/{layout.tsx,page.tsx,globals.css}`, `src/app/api/health/route.ts`, `src/server/config.ts`, `src/application/ports.ts`, `tests/server/config.test.ts`, `scripts/apply-bundle.mjs`.

## Files added in T1.2
`src/client/{endOfSpeech.ts,recordingFormat.ts,recorderErrors.ts,recorder.ts,recorderState.ts,useRecorder.ts}`, `src/components/{StatusPill,LevelMeter,ErrorPanel,RecorderCheck}.tsx`, `src/app/page.tsx` (updated), `tests/client/*.test.ts` (4 files).

## Tests executed (T1.2), actual results
- `npm run check`: lint 0 problems · typecheck clean · **45/45 tests** · build OK.
- Browser end-to-end in headless Chromium with a fake mic playing a generated speech-like WAV (emulated Pixel 7). Auto-stop rode through a 1.5 s mid-story pause and stopped after the rep went quiet (0:11, .webm, 182 KB). Push-to-talk stayed on 12 s until Done. Too-short, mic-denied (NotAllowedError), and unsupported-browser messages are all correct. "Type instead" opens a textarea.
- **Not tested yet:** a real phone, a real voice, outdoor noise, iOS Safari's mp4 recording. These come with deployment (T2.5).
- Bug found and fixed during testing: auto-stopped recordings were mislabelled "manual" (stop-promise ordering). Headless Chrome reports a denied prompt as NotSupportedError, now mapped to the "unsupported" message.

## Tests executed (T1.1), actual results
- `npm run lint`: 0 problems
- `npm run typecheck`: clean
- `npm test`: 5/5 passed (config parsing: defaults, missing key message, empty strings, 5-question cap, invalid values)
- `npm run build`: success (`/` static, `/api/health` dynamic)
- `scripts/apply-bundle.mjs` tested on a simulated local git repo: refuses on uncommitted changes (exit 1); removes files deleted from the bundle; keeps `.env.local`; re-applying the same bundle is a no-op; missing bundle → clear error.
- Manual: the boundary rule fails a `domain/` file that imports `@/providers/*`; `/api/health` without a key → HTTP 500 `CONFIG_INVALID` with a readable message; with a key → 200 with model names; `GROQ_API_KEY` doesn't appear in `.next/static`; no horizontal scroll at 412 px width (emulated Pixel 7, **not a real phone**).

## Known problems / blockers
1. In the cloud session, `api.groq.com` is blocked, so live STT/LLM calls (T1.3+) can't be exercised here. They need a local run with a real key, or the host allowed in this environment.
2. A Groq key is needed (free tier). The daily token quota is shared between live use and the harness.
3. No Vercel access yet; no tester yet.
4. npm prints ERESOLVE peer warnings (ESLint 10 vs eslint-config-next plugins). Harmless; see TECH_STACK.

## Environment variables (names only)
`GROQ_API_KEY`, `GROQ_BASE_URL`, `STT_MODEL`, `STT_LANGUAGE`, `STT_MAX_BYTES`, `STT_TIMEOUT_MS`, `STT_MAX_RETRIES`, `LLM_MODEL`, `LLM_REASONING_EFFORT`, `LLM_TEMPERATURE`, `LLM_TIMEOUT_MS`, `LLM_MAX_RETRIES`, `MAX_FOLLOW_UP_QUESTIONS`, `SIM_LLM_MODEL`, `HARNESS_DAILY_TOKEN_BUDGET`, `HARNESS_RUNS`, `HARNESS_BASE_SEED`, `HARNESS_RPM`.

## Commands
```bash
npm install
cp .env.example .env.local      # then set GROQ_API_KEY
npm run dev                     # http://localhost:3000 ; health: /api/health
npm run check                   # lint + typecheck + test + build
```
Node ≥ 20.9 required (tested on Node 22).

## Next task: T1.4 Debrief agent + speech out (the interview loop)
- Domain: Zod schemas for session, turns and claims (`domain/session.ts`, `domain/visitCard.ts` per VISIT_CARD_SCHEMA), question budget (`domain/questionBudget.ts`), grounding (`domain/grounding.ts`).
- Prompt v1: `src/prompts/interviewer.v1.md` per AGENT_PROMPTS.md (two-sentence read-back, weakest-claim selection, "I believe you. What were their exact words?", never "you're wrong").
- `GroqChatLLM` (strict json_schema, `reasoning_effort: low`, Zod re-validation, 1 retry) behind `LanguageModelProvider`.
- `DebriefService.nextTurn()`: re-derives the question count from turns, forces read-back at 5, drops redundant questions, downgrades ungrounded evidence, falls back to read-back on repeated malformed output; 409 after FINAL.
- `/api/turn` route. Browser TTS (en-IN/hi-IN voice pick, "Vouch" pronunciation, iOS gesture unlock, text fallback).
- UI: the real interview replaces the mic check: opening question → story → ≤ 5 questions → read-back → one correction turn. "Question n of 5" counter. Per-turn latency (record, STT, LLM, TTS start, total).
- AC: unit tests for the 5-question cap (a model that always asks), no question after FINAL, "I don't know" → UNKNOWN with no re-ask, malformed output → retry → read-back; a full interview end to end against a local LLM stand-in. **The live LLM conversation needs the user's Mac (Groq blocked here).**
