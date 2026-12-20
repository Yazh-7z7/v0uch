# HANDOFF: v0uch

_Last updated: 2026-12-20 by Claude Code (cloud), after T2.4 Exports, share links and session log_

## Current owner
**Google Antigravity** (from 2026-12-20, after T2.6; user decision). The Claude Code cloud session finished T1.1–T2.6 and the README. Antigravity now edits source directly in the local folder; change packs are no longer used. Claude's cloud workspace is temporary, so **everything needed is in this repository**: these docs, the prompts, the tests, and the browser/live test tools in `scripts/e2e/`.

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
| T1.3 Speech-to-text + change-pack workflow | Committed (hash in `docs/COMMITS.md`) | (done) |
| T1.4 Debrief agent + speech out | Committed (hash in `docs/COMMITS.md`) | (done) |
| T2.1 Reality score + next best action | Committed (hash in `docs/COMMITS.md`) | (done) |
| T2.2 Final card + follow-up draft | Committed (hash in `docs/COMMITS.md`) | (done) |
| T2.3 Card corrections + editable follow-up | Committed (hash in `docs/COMMITS.md`) | (done) |
| T2.4 Exports, share links, session log | Committed and deployed | (done) |
| T2.5 Live-test fixes | **READY TO COMMIT** (if not yet committed) | `fix(agent): live-test fixes — customer-words guard, fallback questions, rate-limit handling` |
| T2.6 Web-first dark redesign | **READY TO COMMIT** | `feat(ui): web-first dark redesign with design tokens, voice visual and new visit card layout` |
| README, screenshots, e2e tools, handover to Antigravity | **READY TO COMMIT** | `docs: README deliverables and screenshots, e2e test tools, hand over to Antigravity` |
| T2.7 End-to-end navigation + on-device visit history | **READY TO COMMIT** | `feat(ui): end-to-end navigation, journey bar, done screen and on-device visit history` |

## Delivery log
| Delivery | Contains |
|---|---|
| `v0uch-T1.1.tar.gz` (full folder) | Step 0 docs + spec, T1.1 scaffold, `scripts/apply-bundle.mjs` |
| `v0uch-T1.2.tar.gz` (full folder) | + T1.2 recorder |
| `v0uch-T1.3-changes.zip` (change pack) | T1.3 speech-to-text, change-pack workflow docs, `docs/COMMITS.md` (created once, then Antigravity's) |
| `v0uch-T1.4-changes.zip` (change pack) | T1.4 interview loop; deletes `RecorderCheck.tsx` and `TranscriptPanel.tsx` |
| `v0uch-T2.1-changes.zip` (change pack) | T2.1 scoring + NBA (no deletions) |
| `v0uch-T2.2-changes.zip` (change pack) | T2.2 final card + follow-up draft (no deletions) |
| `v0uch-T2.3-changes.zip` (change pack) | T2.3 card corrections (no deletions) |
| `v0uch-T2.4-changes.zip` (change pack) | T2.4 exports + share links (no deletions) |
| `v0uch-T2.5-changes.zip` (change pack) | Live-test fixes; **deletes** `src/prompts/interviewer.v1.ts` and `src/prompts/cardBuilder.v1.ts` (replaced by v2) |
| `v0uch-T2.6-changes.zip` (change pack) | Web-first dark redesign; **deletes** `src/components/LevelMeter.tsx` (replaced by `VoiceOrb.tsx`). Apply after T2.5. |
| `v0uch-README-changes.zip` (change pack, final) | README + screenshots, `scripts/e2e/` test tools, ownership handover to Antigravity (no deletions) |

## Review notes (Antigravity → Claude)
None yet.

## Status
Step 0 and T1.1–T2.4 are committed. **T2.6 (web-first dark redesign) and T2.7 (end-to-end navigation + on-device visit history) are READY TO COMMIT** after T2.5 and the README pack. **Deployed at https://v0uch.vercel.app** (health OK, real models). The first live run (typed answers, real gpt-oss-20b) found three problems, now fixed in code and **READY TO COMMIT**: enthusiasm labelled Evidence (F-005), interview ending after 2 questions (F-006), free-tier rate limit failing the final card (F-007). Still untested: the fixes against the live model (after redeploy), real voice/Whisper, phones. User decision: **stay on the Groq free tier** for live use (ADR-024). Operating rules: one debrief at a time, ~1 minute between debriefs, no harness runs on a real-user test day.

## T2.7 End-to-end navigation + visit history (READY TO COMMIT)
Done by Claude at the user's request after the handover (ADR-026). No API, domain-rule or prompt changes; score and next action still computed by domain code.
ADD: `src/client/{visitStore,useVisits,appRoute,journey,cardExport}.ts`, `src/components/{AppShell,JourneyBar,ConfirmDialog,DoneScreen,VisitsPage,VisitDetail,HowItWorks,CardFieldList}.tsx`, `tests/client/visitStore.test.ts`, `docs/screenshots/{d,m}-{7-done,8-visits,9-how}.png`.
REPLACE: `src/app/page.tsx`, `src/components/{DebriefScreen,CardPreview,Landing,ExportPanel,ScorePanel}.tsx`, `src/components/ui/{Button,Panel}.tsx`, `scripts/e2e/{browser.cjs,README.md}`, `docs/screenshots/{d,m}-{1..6}*.png` (new header), README and docs.
Flow for the demo: Home → Start debrief → Story → Questions → Review → Card (edit, share, save) → **Finish visit** → Done → Visits → reopen.
Tests: `npm run check` **248/248**, lint/typecheck clean, build OK; browser E2E flows A–D pass on phone and desktop sizes (TEST_PLAN).

## T2.6 Web-first dark redesign (READY TO COMMIT)
Design canvas (Claude artifact, owner-only): https://claude.ai/artifact/47gRFFN68rN9QRJTNkgi7a. Tokens in `src/app/globals.css` (ADR-025). No API, domain or prompt changes.
ADD: `src/components/{Landing,VoiceOrb,QuestionProgress,ConversationLog,Wordmark}.tsx`, `src/components/ui/{Button,Panel,Notice,icons}.tsx`.
DELETE: `src/components/LevelMeter.tsx`.
REPLACE: `src/app/{globals.css,layout.tsx,page.tsx}`, `src/components/{DebriefScreen,CardPreview,ScorePanel,LabelBadge,StatusPill,ErrorPanel,FieldEditor,ContextRow,FollowUpDraft,ExportPanel}.tsx`, docs.
Tests: `npm run check` 229/229, lint/typecheck clean, build OK; browser E2E on phone and desktop sizes passes (see TEST_PLAN).

## Files added/changed in T2.5 fixes
ADD: `src/domain/customerWords.ts`, `src/domain/questionBank.ts`, `src/prompts/interviewer.v2.ts`, `src/prompts/cardBuilder.v2.ts`, `tests/domain/customerWords.test.ts`, `tests/domain/questionBank.test.ts`.
DELETE: `src/prompts/interviewer.v1.ts`, `src/prompts/cardBuilder.v1.ts`.
REPLACE: `src/domain/{visitCard,session,visitCardExport}.ts`, `src/application/debrief/{DebriefService,prompting}.ts`, `src/application/card/CardBuilder.ts`, `src/app/api/card/route.ts`, `src/providers/groq/http.ts`, `src/server/config.ts`, `src/client/{turnClient,useDebrief}.ts`, `src/components/{CardPreview,ExportPanel}.tsx`, `.env.example`, tests and docs.

## Tests executed (T2.5 fixes), actual results
`npm run check`: lint clean, typecheck clean, **229/229 tests**, build OK. Browser E2E against the Groq stand-in: pass. Live model re-run: pending redeploy.

## Decisions made by the user (2026-12-20)
- Score criterion 1 needs **positive interest** in the customer's words (ADR-013); the spec example = 2/5.
- The agent is **v0uch**, spoken "Vouch" (ADR-012).
- STT default **whisper-large-v3** (ADR-005).
- Harness on the **Groq free tier**, fewer than ~200 runs, accumulated across days, honest N reported (ADR-015).
- Live app also stays on the **free tier** (ADR-024); rate-limit waits are a documented limitation.

## Key decisions
ADR-002 VAD + manual stop · ADR-003 fetch adapters behind ports · ADR-004 no DB · ADR-007 LLM simulator · ADR-008/009 evidence-only scoring + grounding · ADR-010 rule-based NBA · ADR-013 positive-interest rule · ADR-014 build order · ADR-015 free-tier harness · ADR-016 TypeScript ~6.0 pin.

## Files added/changed in T2.4
ADD: `src/domain/visitCardExport.ts`, `src/client/shareLinks.ts`, `src/components/ExportPanel.tsx`, `tests/domain/visitCardExport.test.ts`, `tests/client/shareLinks.test.ts`.
REPLACE: `src/app/api/card/route.ts` (+ `meta`: models and prompt versions), `src/client/{cardClient,useDebrief}.ts` (`shownAt`), `src/components/CardPreview.tsx`, `tests/app/cardRoute.test.ts`, docs.
DELETE: none.

## Tests executed (T2.4), actual results
- `npm run check`: lint 0 problems · typecheck clean · **206/206 tests** (28 files) · build OK.
- Browser E2E: share links decode exactly; both JSON files downloaded and valid (details in TEST_PLAN.md).

## Files added/changed in T2.3
ADD: `src/domain/cardEdits.ts`, `src/components/{FieldEditor,ContextRow}.tsx`, `tests/domain/cardEdits.test.ts`.
REPLACE: `src/client/useDebrief.ts` (editable card state, `editField`/`editContext`/`editFollowUp`), `src/components/{CardPreview,FollowUpDraft,DebriefScreen}.tsx`, docs.
DELETE: none.

## Tests executed (T2.3), actual results
- `npm run check`: lint 0 problems · typecheck clean · **196/196 tests** (26 files) · build OK.
- Browser E2E: correcting the next step moved the score 1/5 → 2/5; edited follow-up marked "Edited by you"; no horizontal overflow at 360 px (emulated). Details in TEST_PLAN.md.

## Files added/changed in T2.2
ADD: `src/domain/followUp.ts`, `src/prompts/cardBuilder.v1.ts`, `src/application/card/{cardBuilderOutput,CardBuilder}.ts`, `src/app/api/card/route.ts`, `src/client/cardClient.ts`, `src/components/FollowUpDraft.tsx`, `tests/domain/followUp.test.ts`, `tests/application/cardBuilder.test.ts`, `tests/app/cardRoute.test.ts`.
REPLACE: `src/server/providers.ts` (+`createCardBuilder`), `src/client/useDebrief.ts` (final card state), `src/components/{CardPreview,DebriefScreen}.tsx`, `tests/application/jsonSchema.test.ts`, docs.
DELETE: none.

## Tests executed (T2.2), actual results
- `npm run check`: lint 0 problems · typecheck clean · **184/184 tests** (25 files) · build OK (`/api/card` dynamic).
- Unit and browser E2E as logged in TEST_PLAN.md (stand-in model). **Not tested:** the real model's extraction and draft quality.

## Live check for the user (T2.2)
Run one debrief on your Mac (`npm run dev`). On the card screen check: the yellow "Building your final card…" note disappears within a few seconds; the follow-up draft mentions only what the customer said and what you promised; it doesn't claim the customer agreed to anything they didn't. Screenshot the card and send it.

## Files added/changed in T2.1
ADD: `src/domain/{scoring,nextBestAction}.ts`, `src/components/ScorePanel.tsx`, `tests/domain/{scoring,nextBestAction}.test.ts`.
REPLACE: `src/components/CardPreview.tsx` (shows score + NBA), `tests/helpers/fixtures.ts` (+ spec example card), docs (`SCORING_RULES`, `DECISIONS` ADR-010, `TASK_BOARD`, `TEST_PLAN`, `HANDOFF`).
DELETE: none.

## Tests executed (T2.1), actual results
- `npm run check`: lint 0 problems · typecheck clean · **170/170 tests** (22 files) · build OK.
- 32/32 combinations; the spec's example card = **2/5**; NBA = "Send a comparison sheet today; ask for a call with both decision makers." (spec: "Send the sheet today; ask for a call with both decision makers").
- Browser E2E (local Groq stand-in): the card preview shows 1/5 with reasons and an NBA.
- Spec mismatch found and resolved: ADR-010 as first written ("first unmet criterion") wouldn't reproduce the spec's NBA; rule 2 now asks for a call with all known decision makers (SCORING_RULES.md explains).

## Files added/changed in T1.4
ADD: `src/domain/{visitCard,grounding,session,questionBudget,readbackTemplate}.ts`, `src/prompts/interviewer.v1.ts`, `src/application/jsonSchema.ts`, `src/application/debrief/{agentOutput,prompting,DebriefService}.ts`, `src/providers/groq/GroqChatLLM.ts`, `src/app/api/turn/route.ts`, `src/client/{apiClient,turnClient,tts,debriefSession,useDebrief,cardSummary}.ts`, `src/components/{DebriefScreen,CardPreview,LabelBadge}.tsx`, tests: `tests/helpers/fixtures.ts`, `tests/domain/{grounding,questionBudget,readbackTemplate}.test.ts`, `tests/application/{debriefService,jsonSchema}.test.ts`, `tests/providers/groqChat.test.ts`, `tests/app/turnRoute.test.ts`, `tests/client/{turnClient,tts,debriefSession}.test.ts`.
REPLACE: `src/providers/groq/http.ts` (json_validate_failed → retry), `src/server/{config,providers}.ts`, `src/client/transcribeClient.ts` (new network message), `src/app/page.tsx`, `.env.example` (+`LLM_MAX_COMPLETION_TOKENS`, `LLM_STRICT_SCHEMA`), `tests/client/transcribeClient.test.ts`, docs.
DELETE: `src/components/RecorderCheck.tsx`, `src/components/TranscriptPanel.tsx`.

## Tests executed (T1.4), actual results
- `npm run check`: lint 0 problems · typecheck clean · **126/126 tests** (20 files) · build OK (`/api/turn` dynamic).
- Unit ACs: a model that always asks gets exactly 5 questions, then a read-back; a tampered phase can't buy extra questions; turn after FINAL → `SessionFinalizedError`/409 without calling the model; "I don't know" → field stays UNKNOWN, never re-asked; malformed output → one retry → template read-back; an invented quote → UNKNOWN + "ungrounded" flag.
- **Browser E2E** (headless Chromium, fake mic, Pixel 7 emulation, local Groq stand-in answering both STT and chat with a model that always wants to ask): opening → Q1…Q5 → forced read-back → correction → closing → card preview with the fabricated "asked for a quote" downgraded to Unknown; per-turn timings for all 7 turns; typed answer + malformed model output → template read-back; STT 429 → Try again → continued; server unreachable → "Couldn't reach the v0uch server…".
- **Not tested:** the real gpt-oss-20b (question quality, Hinglish, strict-schema acceptance by Groq), real TTS voices, real phones/iOS.

## Live check for the user (T1.4)
1. `.env.local` has `GROQ_API_KEY`. `npm run dev`, open http://localhost:3000 in Chrome, tap **Start debrief**.
2. Tell a made-up 30–60 s story with one vague claim ("she was very interested") and one real quote. Answer the questions; say "I don't know" once.
3. Check: v0uch speaks; only one question per turn; never more than 5; the read-back is two sentences ending "Anything I got wrong?"; your correction lands on the card; the vague claim is **Impression**, not Evidence.
4. Repeat once in Hinglish. Send me: the card screenshot, the "Turn timings" table, and anything odd (log it in FAILURE_LOG.md).
5. If you get a Groq 400 mentioning the schema, set `LLM_STRICT_SCHEMA=false` in `.env.local`, restart, and tell me.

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
1. In the cloud session, `api.groq.com` is blocked, but `v0uch.vercel.app` is allowed, so Claude can drive the deployed API with typed answers (real LLM; STT needs real audio).
2. A Groq key is needed (free tier). The daily token quota is shared between live use and the harness.
3. No real field-rep tester yet (T4). Free-tier rate limits (F-007, ADR-024).
4. npm prints ERESOLVE peer warnings (ESLint 10 vs eslint-config-next plugins). Harmless; see TECH_STACK.

## Environment variables (names only)
`GROQ_API_KEY`, `GROQ_BASE_URL`, `STT_MODEL`, `STT_LANGUAGE`, `STT_MAX_BYTES`, `STT_TIMEOUT_MS`, `STT_MAX_RETRIES`, `LLM_MODEL`, `LLM_REASONING_EFFORT`, `LLM_TEMPERATURE`, `LLM_TIMEOUT_MS`, `LLM_MAX_RETRIES`, `LLM_MAX_COMPLETION_TOKENS`, `LLM_STRICT_SCHEMA`, `MAX_FOLLOW_UP_QUESTIONS`, `SIM_LLM_MODEL`, `HARNESS_DAILY_TOKEN_BUDGET`, `HARNESS_RUNS`, `HARNESS_BASE_SEED`, `HARNESS_RPM`.

## Commands
```bash
npm install
cp .env.example .env.local      # then set GROQ_API_KEY
npm run dev                     # http://localhost:3000 ; health: /api/health
npm run check                   # lint + typecheck + test + build
```
Node ≥ 20.9 required (tested on Node 22).

## Before anything else: make sure the local folder is complete
Apply the change packs in order if not done yet, committing each one (messages in the Commit queue above):
1. `v0uch-T2.5-changes.zip`, then delete `src/prompts/interviewer.v1.ts` and `src/prompts/cardBuilder.v1.ts`.
2. `v0uch-T2.6-changes.zip`, then delete `src/components/LevelMeter.tsx`.
3. `v0uch-README-changes.zip` (README, 12 screenshots, `scripts/e2e/` test tools, eslint ignore, .gitignore, handover docs).
4. `v0uch-T2.7-changes.zip` (navigation, journey bar, Done screen, visit history). Nothing to delete.
Check: `npm run check` → lint clean, typecheck clean, **248/248 tests**, build OK. `src/prompts/` must contain only the **v2** files. Push → Vercel redeploys https://v0uch.vercel.app.

## Remaining work, in priority order
Product rules in AGENTS.md §1–3 still apply (code-enforced 5-question cap, score by code only, no fabrication, nothing auto-sent, no raw audio kept).

### 1. T2.5 finish: verify the live app (≈30 min)
- `curl https://v0uch.vercel.app/api/health` → `ok:true`, `whisper-large-v3`, `openai/gpt-oss-20b`.
- Typed live run: `node scripts/e2e/live.mjs '[…answers…]'` (see `scripts/e2e/README.md`), once in English and once in Hinglish. **AC:** "she loved the plan" ends as Impression (flag `notCustomerWords`); up to 5 questions while fields are open; the final card builds (no 503).
- One **spoken** debrief on Android Chrome (and iPhone Safari if possible), made-up customer: mic prompt, auto-stop on a real voice, spoken questions, Hinglish answer, card, edit, WhatsApp link opens, both downloads, Start→card time. Log results in `docs/TEST_PLAN.md` §4/§5 and any failure in `docs/FAILURE_LOG.md`.
- Still open: F-004 root cause (local "No connection"); confirm the real Whisper on Hindi/Hinglish.
- Free tier (ADR-024): one debrief at a time, ~1 min apart, ≤ 6–8 a day.

### 2. T3 Crash-test harness (≈1.5–2 h). Design: `docs/TEST_PLAN.md` §3, `docs/AGENT_PROMPTS.md` §3, ADR-007/015
- **T3.1 Truth generator** (`harness/truth.ts`, seeded PRNG): product, actual customer statement (with interest signal), who proposed the date, decision makers, main objection, rep promise, customer actions.
- **T3.2 Rep simulator**: an LLM (`SIM_LLM_MODEL`, a different Groq model than the interviewer so free-tier limits are separate) playing 5 personas: honest, inflating, vague, rambling (Hinglish), forgetful. It knows the truth; the interviewer never sees it. Prompt goes in `harness/prompts/rep-simulator.v1.md`.
- **T3.3 Runner** (`npm run harness -- --runs N --seed S --resume`): uses the **same `DebriefService` and prompts as the live app**, then `CardBuilder`. Throttle to RPM/TPM; stop at `HARNESS_DAILY_TOKEN_BUDGET`; append to `harness/out/runs.jsonl`; resume across days without repeating seeds; `--replay <seed>` re-scores a saved transcript.
- **T3.4 Deterministic scorer + report** (plain code, no LLM grading): field accuracy, inflation catch rate (inflating persona), false-accusation rate (honest persona), max questions per run, fabricated facts (Evidence not grounded in truth). Report by persona, field and failure pattern with seeds; rule of three when there are zero failures. Pass criteria: field accuracy ≥ 85%, inflation caught ≥ 70%, false accusations ≤ 5%, ≤ 5 questions in every run, 0 fabricated facts. **Report the real N** (far below ~200 on the free tier); don't tune metrics to pass; log every miss in FAILURE_LOG with its seed. State that a text harness doesn't measure speech recognition.
- Add `"harness"` to package.json scripts; unit-test the scorer.

### 3. T4 Real-user test (spec requirement, ≈1 h). Protocol: `docs/REAL_USER_TEST.md`
- At least 1 (target 2) **real field reps other than the developer**, made-up or first-name-only customers.
- Measure: their own field check ≥ 80% correct, Start→card ≤ 3 min, their answers to the spec's three questions (verbatim), problems the same day.
- **Video under 5 minutes** of a real rep using it, with their reaction to the card. Don't run the harness that day (shared daily tokens).

### 4. T5 Final note and release (≈30 min)
- Finish `docs/NOTE.md`: "what broke" (harness failure table + live-test log), "what the tester experienced" (field check + three answers).
- README: GitHub repo URL, video link, and flip the ⏳ rows (harness, real-user test, video, tester notes) to ✅ **only once true**, with results.
- Walk through `docs/RELEASE_CHECKLIST.md`; rotate the Groq key after public testing; set "Current owner" to `none`.

### Useful facts
- Browser test against a Groq stand-in (no tokens): `scripts/e2e/README.md` §1. Run it after any UI change.
- Design tokens (colours, fonts, motion) are in `src/app/globals.css` (ADR-025). The design canvas link is in the T2.6 section above (Claude artifact, owner's account).
- Groq can't be reached from Claude's cloud sessions; real-model checks run locally or against Vercel.
