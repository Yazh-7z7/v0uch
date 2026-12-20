# v0uch

**Evidence over optimism.**

v0uch is a voice-based field-sales debrief agent. Right after a customer meeting, a field representative talks to v0uch for about two minutes, in English, Hindi or mixed Hindi-English. v0uch listens to their account, asks up to five respectful, evidence-seeking follow-up questions, reads back what it understood, and then produces:

- a **visit card** where every claim is labelled **Evidence**, **Impression** or **Unknown**, with a source quote from the debrief;
- a **reality score (0–5)**, computed by plain application code and never by the LLM;
- a **next best action**;
- an editable **customer follow-up draft**, which the representative shares to WhatsApp themselves;
- a **JSON export** and a **session log** with the transcript and per-turn latency.

The representative speaks to v0uch, and the manager reads the card.

Spec: `docs/spec/Vouch — Problem Statement and Project Definition.pdf` (Option 1, voice agent).

> Status: **Step 0 (planning, aligned with the spec)**. No application code exists yet. See `docs/TASK_BOARD.md` and `docs/HANDOFF.md`.

## What v0uch never does
- Record the customer meeting. It captures only the representative's own debrief.
- Keep raw audio after transcription.
- Send anything to a customer automatically.
- Let the LLM decide the reality score.
- Ask more than five follow-up questions. This limit is enforced in code.
- Invent a fact. "I don't know" is a valid answer, marked Unknown.

## Stack (proposed, pending approval)
Next.js (App Router) · TypeScript strict · Tailwind CSS · Zod v4 · MediaRecorder + Web Audio end-of-speech · Groq Whisper · Groq `openai/gpt-oss-20b` (strict JSON Schema) · browser SpeechSynthesis · Vitest · Vercel. See `docs/TECH_STACK.md`.

## Running (available after Phase 1)
```bash
cp .env.example .env.local   # add GROQ_API_KEY
npm install
npm run dev                  # http://localhost:3000
npm test                     # unit tests (Vitest)
npm run lint && npm run typecheck && npm run build
npm run harness -- --runs 200 --seed 20261220   # crash-test harness (Phase 6)
```
Use HTTPS (or `localhost`) for microphone access on a phone. For on-device testing, use the Vercel preview URL.

## Applying a bundle from the Claude cloud session
```bash
node scripts/apply-bundle.mjs path/to/v0uch-<ticket>.tar.gz
```
See `docs/HANDOFF.md` → "How to apply a bundle".

## Documentation map
| File | Purpose |
|---|---|
| `AGENTS.md` | Persistent rules for every AI agent (Claude, Antigravity) |
| `CLAUDE.md` | Claude-specific responsibilities |
| `docs/PRD.md` | Requirements interpretation |
| `docs/ARCHITECTURE.md` | Modules, data flow, state machine |
| `docs/TECH_STACK.md` | Every stack choice and its verification status |
| `docs/DECISIONS.md` | Decision log (ADRs) |
| `docs/BUILD_PLAN.md` | Phases and time budget |
| `docs/TASK_BOARD.md` | Feature tickets with acceptance criteria |
| `docs/HANDOFF.md` | Current state for the next agent |
| `docs/AGENT_PROMPTS.md` | Interviewer prompt design |
| `docs/VISIT_CARD_SCHEMA.md` | Card contract |
| `docs/SCORING_RULES.md` | Deterministic reality score |
| `docs/TEST_PLAN.md` | Unit tests, harness, manual checks |
| `docs/REAL_USER_TEST.md` | Real field-rep test protocol and results |
| `docs/KNOWN_LIMITATIONS.md` | Honest limits |
| `docs/FAILURE_LOG.md` | Every observed failure |
| `docs/RELEASE_CHECKLIST.md` | Ship gate |
| `docs/NOTE.md` | Spec deliverable note |
| `docs/spec/` | The authoritative spec PDF |
