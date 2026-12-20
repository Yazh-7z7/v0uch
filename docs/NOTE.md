# v0uch: Note (spec deliverable)

_Draft. Sections are filled as the build progresses. Facts are only written once they're true._

## Who it's for and why (four sentences)
Field sales reps in insurance, banking, pharma, lending and real estate sell face to face, and their meetings are never recorded. The only record is the rep's own report, typed from memory and usually optimistic, so managers can't tell evidence from optimism in visit reports. v0uch debriefs the rep by voice right after the meeting, in English, Hindi or a mix, and asks the follow-up questions a good manager would. It produces a visit card where every claim is labelled Evidence, Impression or Unknown, a rule-based reality score, and a follow-up message the rep sends themselves.

## What broke and how we fixed it
Pending: the harness failure table (FAILURE_LOG.md) plus the real-test log.

## What the tester experienced
Pending: field check and answers to the three questions (REAL_USER_TEST.md).

## Next week
Memory across visits; checking scores against real deal outcomes (calibration); playbooks per industry.

## Tools used
Stack (proposed, pending approval): Next.js, TypeScript, Tailwind CSS, Zod, browser MediaRecorder + Web Audio, Groq Whisper large-v3, Groq gpt-oss-20b, browser SpeechSynthesis, Vitest, Vercel.
AI tools used to build it: Claude Code (architecture, planning, implementation) and Google Antigravity (implementation).
