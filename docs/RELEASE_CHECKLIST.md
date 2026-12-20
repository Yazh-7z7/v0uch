# Release checklist: v0uch

Tick only when verified. Write "waived: reason" for a conscious skip.

## Spec "in scope"
- [ ] Browser voice loop: speech in English, Hindi, or a mix; spoken replies out
- [ ] Opening "how did the meeting go?" → free 30–60 s story (not interrupted) → ≤ 5 questions, one per turn → two-sentence read-back → correction
- [ ] Card with Evidence/Impression/Unknown per field, plus a source quote
- [ ] Reality score computed in code, with reasons; golden spec example passes
- [ ] Next best action; follow-up draft editable; share link (WhatsApp, also SMS/email) opened by the rep; nothing auto-sent
- [ ] JSON export of the card; session log with transcript and latency per turn
- [ ] Harness with ~200 seeded runs and a results table

## Spec success criteria
- [ ] ≥ 1 real field rep (target 2) debriefed a real meeting from their day
- [ ] Field check ≥ 80% right
- [ ] Start → finished card ≤ 3 min
- [ ] Harness meets pass criteria, or each miss is written up with its seed
- [ ] Screen recording < 5 min with the rep's reaction

## Spec deliverables
- [ ] GitHub repo: app code, agent prompt, card schema, harness, results table
- [ ] `docs/NOTE.md`: who/why (4 sentences), what broke and fixes, tester experience, next week, tools used incl. AI tools

## Quality, privacy, deploy
- [ ] lint / typecheck / test / build pass (results in HANDOFF)
- [ ] No API key in the client bundle; no audio stored; no transcripts in server logs
- [ ] Customer names first-name or made-up only
- [ ] Public HTTPS URL on Vercel; works on Android Chrome and iOS Safari
