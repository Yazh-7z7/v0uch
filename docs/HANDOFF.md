# HANDOFF: v0uch

_Last updated: 2026-12-20 by Claude Code (cloud), after T1.1 Scaffold_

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

## Commit queue (Antigravity: commit in this order)
| Feature | State | Proposed commit message |
|---|---|---|
| Step 0 planning docs + spec | **READY TO COMMIT** | `docs: establish v0uch planning, spec and handoff system` |
| T1.1 Scaffold + bundle script | **READY TO COMMIT** | `chore(scaffold): set up Next.js, strict TypeScript, Tailwind, Zod, Vitest, ESLint and bundle apply script` |

Committing both together in one commit is fine too.

## Review notes (Antigravity → Claude)
None yet.

## Status
Step 0 is done. **T1.1 Scaffold is done.** The app is a static shell plus `/api/health`. There's no voice feature yet.

## Decisions made by the user (2026-12-20)
- Score criterion 1 needs **positive interest** in the customer's words (ADR-013); the spec example = 2/5.
- The agent is **v0uch**, spoken "Vouch" (ADR-012).
- STT default **whisper-large-v3** (ADR-005).
- Harness on the **Groq free tier**, fewer than ~200 runs, accumulated across days, honest N reported (ADR-015).

## Key decisions
ADR-002 VAD + manual stop · ADR-003 fetch adapters behind ports · ADR-004 no DB · ADR-007 LLM simulator · ADR-008/009 evidence-only scoring + grounding · ADR-010 rule-based NBA · ADR-013 positive-interest rule · ADR-014 build order · ADR-015 free-tier harness · ADR-016 TypeScript ~6.0 pin.

## Files added in T1.1
`package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs` (incl. layer-boundary rules), `vitest.config.mts`, `src/app/{layout.tsx,page.tsx,globals.css}`, `src/app/api/health/route.ts`, `src/server/config.ts`, `src/application/ports.ts`, `tests/server/config.test.ts`, `scripts/apply-bundle.mjs`.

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

## Next task: T1.2 Recorder + end-of-speech
- MediaRecorder wrapper with mime negotiation (`audio/webm;codecs=opus` → `audio/mp4` fallback) and correct file extension.
- Pure silence detector over amplitude frames: opening story needs ≥ 5 s of speech, then 2.5 s of silence; answers need 1.5 s. Unit-tested with synthetic frames.
- A "Done" button always visible (manual stop); push-to-talk toggle; 120 s cap; 0.5 s minimum.
- Recoverable states: permission denied, unsupported browser, empty recording. Typed-answer fallback.
- UI: status pill (Ready / Listening / Processing / Speaking / Your turn), elapsed timer, recording length shown after stop.
- AC: detector tests pass; on a real phone a 60 s story with pauses isn't cut off; manual stop works; denying the mic shows a recoverable message.
