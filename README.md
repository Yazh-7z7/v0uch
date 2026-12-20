# v0uch

**Evidence over optimism.**

v0uch is a voice debrief agent for field sales reps. Right after a customer meeting, the rep talks to v0uch for about two minutes, in English, Hindi or a mix of both. v0uch listens, asks up to five follow-up questions to check the evidence, reads back what it understood, and produces a **visit card** that separates what the customer actually said or did from what the rep believes or hopes.

The rep talks to v0uch; the manager reads the card.

**Live app:** https://v0uch.vercel.app (Chrome or Safari; allow the microphone)
**Spec:** [`docs/spec/Vouch — Problem Statement and Project Definition.pdf`](docs/spec/) (Option 1, voice agent)

<p align="center">
  <img src="docs/screenshots/d-1-home.png" alt="v0uch home screen on desktop" width="100%">
</p>

---

## Contents
1. [Deliverables checklist](#deliverables-checklist)
2. [Screenshots](#screenshots)
3. [What it does](#what-it-does)
4. [Product rules enforced in code](#product-rules-enforced-in-code)
5. [Reality score](#reality-score)
6. [Architecture](#architecture)
7. [Tech stack](#tech-stack)
8. [Run it locally](#run-it-locally)
9. [Configuration](#configuration)
10. [Testing](#testing)
11. [What broke and how we fixed it](#what-broke-and-how-we-fixed-it)
12. [Known limitations](#known-limitations)
13. [Documentation map](#documentation-map)

---

## Deliverables checklist

The spec's deliverables table, with the honest status of each.

| Spec asks for | What we deliver | Where | Status |
|---|---|---|---|
| A working voice agent | Mobile and web app: spoken debrief → up to 5 questions → read-back → correction → visit card | https://v0uch.vercel.app | ✅ Deployed; the full flow is tested in a browser. Real-phone test pending. |
| Video under 5 minutes of a real person using it | Screen recording of a real rep's debrief and their reaction to the card | `docs/REAL_USER_TEST.md` (link to be added) | ⏳ **Not done yet.** Needs a real field rep other than the developer. |
| GitHub repo with source, prompts and configs | App code, the agent's prompts, the card schema, the scoring rules, `.env.example` | This repository | ✅ |
| The agent's prompt | Versioned prompts, documented separately | `src/prompts/interviewer.v2.ts`, `src/prompts/cardBuilder.v2.ts`, `docs/AGENT_PROMPTS.md` | ✅ |
| Card schema | Typed Zod schema with an Evidence / Impression / Unknown label on every field | `src/domain/visitCard.ts`, `docs/VISIT_CARD_SCHEMA.md` | ✅ |
| Reality score computed by code | A pure function, one point per criterion, never touched by the LLM | `src/domain/scoring.ts`, `docs/SCORING_RULES.md` | ✅ |
| Crash-test harness and results table | Seeded truth generator, LLM simulator with 5 rep personas, deterministic scorer | `docs/TEST_PLAN.md` §3, `docs/TASK_BOARD.md` T3 | ⏳ **Not built yet** (T3). Designed and documented; runs on the Groq free tier, so it will reach far fewer than ~200 runs (ADR-015). |
| Note: who it's for and why | Four sentences | `docs/NOTE.md` | ✅ |
| Note: what broke and how we fixed it | Failure log from development and the live test (harness table to follow) | `docs/FAILURE_LOG.md`, [below](#what-broke-and-how-we-fixed-it) | 🟡 Live-test failures logged and fixed; harness table pending |
| Note: what the tester experienced | Field check plus the tester's answers to the three questions | `docs/REAL_USER_TEST.md` | ⏳ Pending the real-user test |
| Note: next week | Memory across visits, checking scores against outcomes, playbooks per industry | `docs/NOTE.md` | ✅ |

**Product features (spec + brief)**

| Feature | Status |
|---|---|
| Spoken debrief in English, Hindi and Hinglish (Whisper large-v3) | ✅ Built. Hindi and Hinglish accuracy not yet measured on real voices. |
| Opening question, then an uninterrupted 30–60 s account | ✅ Automatic stop after a pause of about 2.5 s, plus a **Done** button and a push-to-talk switch |
| Up to 5 adaptive questions, one per turn, **cap enforced in code** | ✅ |
| "I don't know" accepted, never asked again | ✅ |
| Two-sentence read-back, then a correction turn | ✅ |
| Visit card with Evidence / Impression / Unknown and source quotes | ✅ |
| Rule-based reality score 0–5 with the reason for each point | ✅ |
| Next best action (rule-based) | ✅ |
| Editable follow-up draft in the rep's language | ✅ |
| WhatsApp / SMS / email / copy: the rep reviews and sends it | ✅ Nothing is sent automatically |
| Rep corrections to the card, with the score recomputed | ✅ Corrected fields are marked "Edited by you" |
| JSON export of the card | ✅ |
| Session log: transcript and timing per turn, no audio | ✅ |
| Spoken questions (browser speech) with a text fallback | ✅ |
| Recoverable errors: mic blocked, no mic, network, rate limit, silence | ✅ |
| Web-first dark UI that also works on phones | ✅ (T2.6) |
| End-to-end navigation: top nav, journey bar (Story → Questions → Review → Card → Send), leave-without-losing-work guard, Done screen | ✅ (T2.7) |
| Visit history on the device: list with score and next action, reopen, share or download again, delete | ✅ (T2.7) Stored in this browser only, never on a server |

---

## Screenshots

> These come from the automated browser test (headless Chromium), with a stand-in for the Groq API, so the conversation text is test data and not real model output. "Priya" is a made-up customer.

### Desktop (1440 × 900)

| Home | Listening |
|---|---|
| ![Home](docs/screenshots/d-1-home.png) | ![Listening](docs/screenshots/d-2-listening.png) |
| **Question with the conversation log** | **Visit card: score, next best action, labelled fields** |
| ![Question](docs/screenshots/d-3-question.png) | ![Visit card](docs/screenshots/d-4-card.png) |
| **Correcting a field (the score updates)** | **Follow-up draft and sharing** |
| ![Edit field](docs/screenshots/d-5-edit-field.png) | ![Follow-up](docs/screenshots/d-6-follow-up.png) |
| **Finish visit: done screen** | **Visits saved on this device** |
| ![Done](docs/screenshots/d-7-done.png) | ![Visits](docs/screenshots/d-8-visits.png) |
| **How it works** | |
| ![How it works](docs/screenshots/d-9-how.png) | |

### Phone (Pixel 7 emulation)

| Home | Listening | Question |
|---|---|---|
| ![Home](docs/screenshots/m-1-home.png) | ![Listening](docs/screenshots/m-2-listening.png) | ![Question](docs/screenshots/m-3-question.png) |
| **Visit card** | **Editing a field** | **Follow-up and save** |
| ![Card](docs/screenshots/m-4-card.png) | ![Edit](docs/screenshots/m-5-edit-field.png) | ![Follow-up](docs/screenshots/m-6-follow-up.png) |
| **Done** | **Visits** | **How it works** |
| ![Done](docs/screenshots/m-7-done.png) | ![Visits](docs/screenshots/m-8-visits.png) | ![How it works](docs/screenshots/m-9-how.png) |

A design canvas with all four screens and their states (home, live interview, visit card, loading and errors) was made alongside the build. The palette is black `#000000`, dark brown `#1D150F`, brown `#392815` and cream `#DDD7C2` (ADR-025).

---

## What it does

```
Rep taps Start ─► v0uch: "How did the meeting go?"  (spoken)
      │
      ▼
Rep speaks 30–60 s ─► MediaRecorder ─► /api/transcribe (Whisper) ─► "I heard …"
      │
      ▼
/api/turn (gpt-oss-20b, strict JSON) ─► updated working card + ONE question or the read-back
      │            (code: 5-question cap, no repeat questions, quotes grounded in the transcript)
      ▼
… up to 5 questions … ─► two-sentence read-back ─► rep corrects ─► closing line
      │
      ▼
/api/card (one final pass) ─► visit card + follow-up draft
      │
      ▼
Score and next best action computed in the browser by domain code ─► rep edits ─► share / export
      │
      ▼
Card saved to this browser (Visits) ─► Finish visit ─► Done screen ─► next debrief
```

Each label on the card means one thing:

| Label | Meaning | Example |
|---|---|---|
| **✓ Evidence** | Something specific the customer said or did, as the rep reported it | "She said the premium feels high." |
| **~ Impression** | The rep's read, assumption or hope | "She loved the plan." / "I think they'll close next week." |
| **? Unknown** | Not discussed, not confirmed, or "I don't know" | "No idea who else is involved." |

---

## Product rules enforced in code

These hold even if the model ignores its prompt:

- **Max 5 follow-up questions.** The server counts them from the conversation itself and never trusts a counter sent by the browser. A sixth question is impossible.
- **Exactly one question per turn.** Extra question sentences in the model's acknowledgement are removed.
- **No question about something already answered** or already asked. A repeated question is swapped for a fixed one about the next open field, in the rep's language (ADR-023).
- **No invented quotes.** An Evidence quote that doesn't appear in what the rep said is downgraded to Unknown and flagged (ADR-009).
- **Enthusiasm isn't evidence.** Interest labelled Evidence must report the customer's own words or actions ("she said…", "usne kaha…"). Otherwise it's downgraded to Impression and flagged (ADR-023).
- **The score is never the LLM's.** The model only extracts facts; `scoreCard()` decides each point (ADR-008).
- **The follow-up can't claim an agreement the customer never made.** A draft that says "agreed", "confirmed" or "pakka" without customer evidence is replaced with a safe template.
- **Nothing is sent automatically.** Share links only open the rep's own app with the text filled in.
- **Privacy.** Only the rep's debrief is recorded, never the meeting. Audio is sent once for transcription and isn't stored or logged. Exports contain no audio, and file names carry no customer names.

---

## Reality score

One point for each condition. Only **Evidence** that is backed by the transcript can earn a point.

| # | Criterion | Met when |
|---|---|---|
| 1 | Interest in the customer's own words | Evidence, and the customer's words show **positive** interest; a hedge like "I'll get back to you" doesn't count (ADR-013) |
| 2 | A date the customer proposed or agreed to | Evidence, with a date, proposed or agreed by the customer |
| 3 | Every decision maker identified | Evidence, and no unknown others |
| 4 | Main objection known | Evidence |
| 5 | A concrete customer action | Evidence of an action, such as sharing documents or asking for a quote |

The spec's own example card scores exactly **2/5**, and a unit test checks that. All 32 on/off combinations of the five criteria are tested. Full rules: `docs/SCORING_RULES.md`.

---

## Architecture

```
src/
  app/            Next.js App Router: page, layout, design tokens (globals.css), API routes
    api/transcribe  POST audio → Whisper → text           (validated, audio never stored)
    api/turn        POST session → one agent turn         (5-cap, grounding, retries)
    api/card        POST finished session → final card + follow-up draft
    api/health      config check (no secrets returned)
  application/    use cases: DebriefService, CardBuilder, transcribeTurn, ports (interfaces)
  domain/         pure business rules: visitCard, scoring, nextBestAction, grounding,
                  customerWords, questionBank, questionBudget, followUp, cardEdits, exports
  providers/groq/ Whisper + chat adapters behind the ports (only place that knows Groq)
  prompts/        interviewer.v2, cardBuilder.v2 (versioned, documented in AGENT_PROMPTS.md)
  client/         recorder, end-of-speech detection, TTS, API clients, useDebrief state machine
  components/     UI (Landing, DebriefScreen, VoiceOrb, CardPreview, ScorePanel, editors, ui/*)
  server/         env config (Zod), provider wiring
```

- **The domain layer is pure.** An ESLint rule stops `domain/` from importing providers, the framework or the LLM.
- **Providers sit behind interfaces** (`SpeechToTextProvider`, `LanguageModelProvider`), so a different vendor can be swapped in without touching the debrief logic.
- **The server is stateless.** The browser holds the session, and the server re-checks the question count each turn. There's no database (ADR-004).
- **API keys stay on the server.** The browser only ever calls v0uch's own `/api/*` routes.

Details: `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` (ADR-001 to ADR-025).

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript (strict) |
| Styling | Tailwind CSS 4 with design tokens; Geist and Geist Mono fonts |
| Validation | Zod 4 at every API boundary and for model output |
| Speech in | Browser MediaRecorder + Web Audio end-of-speech detection |
| Speech to text | Groq `whisper-large-v3` (`whisper-large-v3-turbo` can be switched on) |
| LLM | Groq `openai/gpt-oss-20b` with strict JSON Schema output |
| Speech out | Browser SpeechSynthesis (Indian English and Hindi voices, with a text fallback) |
| Tests | Vitest (unit and route tests); Playwright scripts for the browser checks |
| Hosting | Vercel |

Why each was chosen, and what else was considered: `docs/TECH_STACK.md`.

---

## Run it locally

Requires **Node 20.9 or newer** and a Groq API key (the free tier works).

```bash
npm install
```
```bash
cp .env.example .env.local
```
Then set `GROQ_API_KEY` in `.env.local`. Never commit that file.
```bash
npm run dev
```
Open http://localhost:3000. The health check is at http://localhost:3000/api/health.

The microphone only works over HTTPS or on `localhost`. On a phone, use the Vercel URL.

All checks (lint, type check, unit tests, build):
```bash
npm run check
```

---

## Configuration

All settings are environment variables; `.env.example` lists each one with its default. Only `GROQ_API_KEY` is required.

| Variable | Purpose |
|---|---|
| `GROQ_API_KEY` | Server-side only, never sent to the browser |
| `STT_MODEL` / `LLM_MODEL` | Model IDs (`whisper-large-v3`, `openai/gpt-oss-20b`) |
| `LLM_MAX_COMPLETION_TOKENS` | Defaults to 1500, sized for Groq's free-tier limit of 8K tokens per minute (ADR-024) |
| `LLM_STRICT_SCHEMA` | Set to `false` if Groq ever rejects strict JSON Schema |
| `MAX_FOLLOW_UP_QUESTIONS` | Capped at 5 in code, whatever the value |
| `HARNESS_*`, `SIM_LLM_MODEL` | Reserved for the crash-test harness (T3) |

---

## Testing

| Layer | What | Result |
|---|---|---|
| Unit and route tests | 248 tests: score (all 32 combinations plus the spec example), labels, grounding, customer-words check, question cap, no question after the debrief ends, "I don't know", empty or malformed speech-to-text, malformed model output, 429 handling, JSON export round trip, WhatsApp/SMS/email encoding, session log, on-device visit history (corrupt or tampered storage skipped), routes, journey steps | ✅ 248/248 passing |
| Browser end-to-end | Headless Chromium with a simulated microphone and a Groq stand-in, at phone **and** desktop size: full voice interview, edit → score change, share links, both downloads, malformed model output, rate-limit retry, server unreachable, no overflow at 360 px | ✅ Passing |
| Live check | Typed debrief against the deployed app with the **real** gpt-oss-20b | ✅ Ran; found 3 problems, all fixed (F-005 to F-007) |
| Real phones | Android Chrome, iPhone Safari, real voices | ⏳ Pending |
| Crash-test harness | 5 personas, seeded, deterministic scorer. Pass criteria: field accuracy ≥ 85%, inflation caught ≥ 70%, false accusations ≤ 5%, ≤ 5 questions, zero invented facts | ⏳ Not built yet (T3) |
| Real-user test | A field rep other than the developer: field check ≥ 80%, under 3 minutes, video | ⏳ Pending (T4) |

> A text-only harness can't measure speech-recognition quality. That needs real voices, which the real-user test provides.

Full plan and results: `docs/TEST_PLAN.md`. How to rerun the browser and live checks: `scripts/e2e/README.md`.

---

## What broke and how we fixed it

From `docs/FAILURE_LOG.md`. The first live run used the real model:

| ID | What happened | Fix |
|---|---|---|
| F-005 | "She loved the plan" was labelled **Evidence** of interest | Prompt v2, plus a code check: interest needs the customer's reported words, otherwise it becomes Impression |
| F-006 | The model repeated a question, so the interview ended after 2 questions and never asked about the date | A repeated question is replaced by a fixed question about the next open field; the read-back comes only when nothing is left |
| F-007 | The free-tier rate limit failed the final card (503) | Smaller output budget, waiting out Groq's `retry-after` for up to 20 s, one automatic retry of the card, and a clear "try again in N min" message |
| F-004 | "No connection" on a laptop when the local server had stopped | Clearer message: "Couldn't reach the v0uch server…" |
| F-003 | The spec's example card says 2/5, but its rules applied literally give 3/5 | Criterion 1 now requires **positive** interest (user decision, ADR-013) |

The crash-test failure table will be added after T3.

---

## Known limitations

These are the main ones; the full list is in `docs/KNOWN_LIMITATIONS.md`.
- **Turn-based voice**, not full duplex: you can't interrupt v0uch mid-sentence, and replies aren't streamed.
- **Groq free tier**: about 6–8 debriefs a day, one at a time. A fast debrief may wait up to 20 s for the rate limit.
- **Browser voices vary by phone.** A Hindi voice may be missing, in which case the text stays on screen.
- **Whisper on Hinglish** can garble names and numbers. The read-back is there to catch this.
- **The customer-words check is a word list.** An unusual phrasing of a real quote can be downgraded; the rep can correct it on the card.
- **No database or sign-in.** Refreshing mid-debrief loses that debrief, and anyone with the URL uses the shared API key.
- **Dark theme only.**

---

## Documentation map

| File | Purpose |
|---|---|
| `AGENTS.md` / `CLAUDE.md` | Rules for the AI agents (Claude Code, Antigravity) that built this |
| `docs/PRD.md` | Requirements, based on the spec |
| `docs/ARCHITECTURE.md` | Modules, data flow, state machine |
| `docs/TECH_STACK.md` | Each stack choice and how it was checked |
| `docs/DECISIONS.md` | Decision log (ADR-001 to ADR-025) |
| `docs/BUILD_PLAN.md` / `docs/TASK_BOARD.md` | Plan and tickets with acceptance criteria |
| `docs/HANDOFF.md` | Current state, commit queue, next task |
| `docs/AGENT_PROMPTS.md` | Prompt design and change log |
| `docs/VISIT_CARD_SCHEMA.md` | Card contract |
| `docs/SCORING_RULES.md` | Reality score and next best action rules |
| `docs/TEST_PLAN.md` | Tests, harness design, results log |
| `docs/REAL_USER_TEST.md` | Real field-rep test protocol and results |
| `docs/FAILURE_LOG.md` | Every observed failure and its fix |
| `docs/KNOWN_LIMITATIONS.md` | Honest limits |
| `docs/RELEASE_CHECKLIST.md` | Ship gate |
| `docs/NOTE.md` | The spec's written note |
| `docs/screenshots/` | The screenshots above |
| `scripts/e2e/` | Browser test (Groq stand-in, simulated mic) and live typed-debrief script; how to run them is in its README |
| `docs/spec/` | The spec PDF |

---

Built with Claude Code (architecture, planning, implementation) and Google Antigravity (review, commits, pushes).
