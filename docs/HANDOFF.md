# HANDOFF: v0uch

_Last updated: 2026-12-20 by Claude Code (cloud), after T1.2 Recorder + end-of-speech_

## Current owner
**Claude Code (cloud)**.

## Working mode
- **Claude Code (cloud session)** plans and writes code, marks features READY TO COMMIT here, and sends the full folder bundle (`v0uch.tar.gz`, without `node_modules` and `.next`).
- The **user** applies each bundle to their local `v0uch/` folder with **one command**, and manages it with **Antigravity**, which reviews, commits and pushes.

### How to apply a bundle (every time, nothing else)
```bash
node scripts/apply-bundle.mjs ~/Downloads/v0uch-T1.2.tar.gz
```
Run it from inside the local `v0uch/` folder. It refuses to run if there are uncommitted changes, replaces project files with the bundle's (removing deleted files too), and never touches `.git`, `.env.local`, `node_modules` or `.next`. Then ask Antigravity: *"Show git status, run npm install and npm run check, then commit with the message in docs/HANDOFF.md → Commit queue."*
**Very first time only** (no folder yet): unpack the bundle normally (`tar -xzf v0uch-T1.1.tar.gz`) and let Antigravity `git init` and commit.

### Rules that prevent confusion
1. One bundle = one feature = one commit. Bundles are named `v0uch-<ticket>.tar.gz`.
2. Always apply the whole bundle with the script. Never copy single files.
3. Don't edit files locally between bundles. If Antigravity or the user changes something, upload the changed files to Claude before the next feature, or the next bundle overwrites them.
4. If lost: `git status` shows what's different; `git checkout .` returns to the last commit.

## Bundle log
| Bundle | Contains | Commit message |
|---|---|---|
| `v0uch-T1.1.tar.gz` | Step 0 docs + spec, T1.1 scaffold, `scripts/apply-bundle.mjs` | see Commit queue |
| `v0uch-T1.2.tar.gz` | Everything above + T1.2 recorder | If T1.1 isn't committed yet, commit T1.1 and T1.2 together, or apply T1.1 first |

## Commit queue (Antigravity: commit in this order)
| Feature | State | Proposed commit message |
|---|---|---|
| Step 0 planning docs + spec | **READY TO COMMIT** | `docs: establish v0uch planning, spec and handoff system` |
| T1.1 Scaffold + bundle script | **READY TO COMMIT** | `chore(scaffold): set up Next.js, strict TypeScript, Tailwind, Zod, Vitest, ESLint and bundle apply script` |
| T1.2 Recorder + end-of-speech | **READY TO COMMIT** | `feat(voice): add mic recorder with end-of-speech detection, push-to-talk and recoverable errors` |

Committing both together in one commit is fine too.

## Review notes (Antigravity → Claude)
None yet.

## Status
Step 0, T1.1 and **T1.2 are done.** The home screen is a working **mic check**: Start → records → stops automatically when the rep pauses (or Done / push-to-talk) → shows length, format and local playback. There's no transcription or agent yet (T1.3–T1.4).

## Decisions made by the user (2026-12-20)
- Score criterion 1 needs **positive interest** in the customer's words (ADR-013); the spec example = 2/5.
- The agent is **v0uch**, spoken "Vouch" (ADR-012).
- STT default **whisper-large-v3** (ADR-005).
- Harness on the **Groq free tier**, fewer than ~200 runs, accumulated across days, honest N reported (ADR-015).

## Key decisions
ADR-002 VAD + manual stop · ADR-003 fetch adapters behind ports · ADR-004 no DB · ADR-007 LLM simulator · ADR-008/009 evidence-only scoring + grounding · ADR-010 rule-based NBA · ADR-013 positive-interest rule · ADR-014 build order · ADR-015 free-tier harness · ADR-016 TypeScript ~6.0 pin.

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
`GROQ_API_KEY`, `GROQ_BASE_URL`, `STT_MODEL`, `STT_LANGUAGE`, `STT_MAX_BYTES`, `LLM_MODEL`, `LLM_REASONING_EFFORT`, `LLM_TEMPERATURE`, `LLM_TIMEOUT_MS`, `LLM_MAX_RETRIES`, `MAX_FOLLOW_UP_QUESTIONS`, `SIM_LLM_MODEL`, `HARNESS_DAILY_TOKEN_BUDGET`, `HARNESS_RUNS`, `HARNESS_BASE_SEED`, `HARNESS_RPM`.

## Commands
```bash
npm install
cp .env.example .env.local      # then set GROQ_API_KEY
npm run dev                     # http://localhost:3000 ; health: /api/health
npm run check                   # lint + typecheck + test + build
```
Node ≥ 20.9 required (tested on Node 22).

## Next task: T1.3 `/api/transcribe` + Whisper adapter
- `POST /api/transcribe` (multipart: `audio` file). Validate size (`STT_MAX_BYTES`), mime/extension (webm, mp4, m4a, ogg, wav), non-empty.
- `GroqWhisperSTT` implementing `SpeechToTextProvider` via `fetch` (`/audio/transcriptions`, model from `STT_MODEL`, `response_format: verbose_json`, optional `STT_LANGUAGE`), with timeout and one retry on 5xx/429.
- Audio never written to disk or logs. Return `{ text, language, sttMs }`.
- Typed errors: 413 too large, 415 bad format, 422 empty audio / empty transcript, 502 provider error, 500 config.
- Client: after a recording, upload it and show the transcript + `uploadAndSttMs` and `sttMs`.
- AC: unit tests with mocked fetch (success, empty text, whitespace, non-JSON, 429, 5xx, timeout); route tests for 413/415/422. **A live Whisper call (EN/HI/Hinglish) can't run in the cloud session (api.groq.com blocked) and must be done locally with a real key.** Report it as untested until then.
