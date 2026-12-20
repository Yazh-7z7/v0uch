# AGENTS.md: Persistent instructions for all AI agents working on v0uch

These instructions apply to every agent (Claude Code, Google Antigravity, others). Before doing anything, read this file and then `docs/HANDOFF.md`.

## 1. Source of truth
1. `docs/spec/Vouch — Problem Statement and Project Definition.pdf` (the product spec; the product is now named **v0uch**). Don't silently change its requirements.
2. `docs/PRD.md`, `docs/VISIT_CARD_SCHEMA.md`, `docs/SCORING_RULES.md`.
3. `docs/DECISIONS.md`. A recorded decision changes only through a new ADR entry.

If code and docs disagree, stop and fix the docs or the code. Don't leave the divergence in place.

## 2. Product invariants (never violate)
- Every card claim is exactly one of `EVIDENCE` | `IMPRESSION` | `UNKNOWN`.
  - EVIDENCE: a specific customer statement or action the rep reported.
  - IMPRESSION: the rep's interpretation, assumption or prediction. Adjectives and enthusiasm count as impression.
  - UNKNOWN: unavailable, unconfirmed, or explicitly not known.
- A vague answer is never upgraded to EVIDENCE just because the agent asked a question.
- Never invent customer quotes, agreements, names, dates or numbers. Every EVIDENCE claim carries a source quote that must appear in the debrief transcript. Code enforces this (`domain/grounding`).
- The reality score (0–5) is computed **only** by `src/domain/scoring`. The LLM never produces or overrides the number.
- At most **5** follow-up questions per debrief, enforced in `src/application/debrief` (code, not prompt). One question per turn. No questions after the session is finalised.
- "I don't know" is a valid answer and maps to UNKNOWN.
- Never accuse. Be sceptical of adjectives, not of people. Never say "you're wrong".
- The read-back is two sentences.
- The harness interviewer uses the same prompt as the live app and never sees the truth record. The harness scorer is plain code.
- Never record the customer meeting. Capture only the rep's debrief. Don't persist raw audio.
- Never send a follow-up automatically. WhatsApp sharing is a `wa.me` link the rep opens and sends.
- Use made-up or first-name-only customer references in tests and fixtures.

## 3. Engineering rules
- TypeScript `strict`. No `any` without a comment justifying it.
- Layers (imports flow downward only):
  `app/ (UI + route handlers)` → `application/` → `domain/` ← `providers/` (implement interfaces declared in `application/ports`).
  `domain/` imports nothing from `providers/`, `app/` or any vendor SDK.
- Every external AI call goes through a server route. API keys never reach the browser, and no variable uses the `NEXT_PUBLIC_` prefix for secrets.
- Model IDs and provider config come from env (`src/server/config.ts`, Zod-validated). Never hardcode keys, URLs or model IDs in logic.
- Validate all untrusted input at API boundaries with Zod. Validate every LLM response with Zod even when strict JSON Schema is used.
- Prompts live in `src/prompts/*.md`, are versioned (`PROMPT_VERSION`), and are documented in `docs/AGENT_PROMPTS.md`.
- No database, auth, CRM integration, cross-visit memory or extra AI models unless there's an ADR.
- Keep dependencies minimal. Any new runtime dependency needs a line in `docs/TECH_STACK.md`.
- Small, cohesive functions and meaningful error messages.

## 4. Workflow per feature
1. Take the next ticket from `docs/TASK_BOARD.md` and mark it `IN PROGRESS (agent name)`.
2. Implement only that ticket.
3. Run `npm run lint && npm run typecheck && npm test && npm run build`, plus any ticket-specific manual check.
4. Verify the real user experience (open the page and use it), not just compilation.
5. Update `docs/TASK_BOARD.md`, `docs/HANDOFF.md`, and `docs/FAILURE_LOG.md` / `docs/DECISIONS.md` if relevant.
6. Commit with a conventional message (`feat(voice): …`), but only when a git repo is in use. Never force-push. Never commit `.env.local`, secrets, audio or real customer data.

Report honestly. If a test wasn't run, say so. Never present a mock, stub or simulation as a working feature.

## 5. Multi-agent coordination (user's workflow, 2026-12-20)
Claude Code works in a **cloud session**. After each feature it sends a **change pack**: a list of files to add, replace or delete, plus a zip containing only those files, with their folder paths. The user applies it to their local `v0uch/` folder, which Antigravity manages.

| Role | Agent | Does | Doesn't |
|---|---|---|---|
| Planner + coder | **Claude Code** (cloud session) | Writes tickets, scaffolds, writes code, runs checks, updates docs, marks a feature **READY TO COMMIT** in `HANDOFF.md`, sends the bundle | Doesn't touch git |
| Folder manager | **User** | Applies each change pack (unzip over the folder, then delete the files the change list says to delete) | Doesn't edit files between packs |
| Reviewer + publisher | **Google Antigravity** | When HANDOFF says READY TO COMMIT: reviews the diff, runs the checks, commits with the message given in HANDOFF, pushes to GitHub, then records the hash in **`docs/COMMITS.md`** (its own file; it never edits HANDOFF.md) | Doesn't edit source files while Claude owns the code; records problems in `HANDOFF.md` → "Review notes" or `FAILURE_LOG.md` instead |

- Only one agent modifies source files at a time. The owner is named in `docs/HANDOFF.md` under "Current owner" (default: Claude Code). Ownership changes only when the user says so.
- Antigravity doesn't commit while a feature is IN PROGRESS. Half-written features never reach GitHub.
- Claude Code doesn't start the next feature's edits until the previous one is COMMITTED, or the user says to continue.
- Before handing over: finish or cleanly stop the current ticket, inspect the full diff, run the checks, update `HANDOFF.md`, and set "Current owner" to `none`.
- On pickup: read `AGENTS.md` and then `HANDOFF.md`, run the checks to confirm the stated state, then claim ownership.

## 6. Commands (available from Phase 1)
```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npm run harness -- --runs 200 --seed 20261220
```

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
