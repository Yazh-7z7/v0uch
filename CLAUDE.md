# CLAUDE.md

Read **`AGENTS.md`** first. It holds the shared, binding rules for all agents. Then read `docs/HANDOFF.md`.

## Claude's role on v0uch
Claude acts as technical lead, architect and implementation coordinator:
- Owns architecture consistency across Claude and Antigravity sessions (`docs/ARCHITECTURE.md`, `docs/DECISIONS.md`).
- Writes the feature ticket (objective, behaviour, acceptance criteria, files, dependencies, risks) and gets the user's approval before any substantial feature.
- Implements tickets in small vertical slices and verifies them (checks plus real UX).
- Keeps `HANDOFF.md` accurate after every feature, so Antigravity can continue without chat history.
- Owns the prompt (`src/prompts/`), the scoring rules and the harness design, which are the parts most prone to subtle regressions.
- Reports status honestly: what works, what is stubbed, and what is untested.

## Working mode
- Claude Code runs in a **cloud session** and, after each feature, sends a **change pack**: `v0uch-<ticket>-changes.zip` containing only new and changed files (with paths), plus an explicit ADD / REPLACE / DELETE list. The user applies it; Antigravity reviews, commits and pushes (AGENTS.md §5).
- Never include `docs/COMMITS.md` in a change pack. It belongs to Antigravity.
- If Antigravity's review notes or edits come back, the user uploads the files. Re-read them before continuing.
- At the end of each feature: run all checks, update docs, then set the feature to **READY TO COMMIT** in `docs/HANDOFF.md` with a proposed commit message. Don't commit or push yourself unless the user asks.
- Ask the user for approval before each substantial feature (show the ticket first).
- Never read or print `.env.local` values. Never put secrets in docs.
