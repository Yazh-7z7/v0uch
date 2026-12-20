# Build plan: v0uch

The spec's budget: **the build fits in 5–6 hours.** The spec's plan, with our mapping:

| # | Spec step | Spec time | Our tickets | Exit criteria |
|---|---|---|---|---|
| 0 | (Open decision: the stack) | before any code | T0.x | Stack approved; docs aligned with the spec |
| 1 | **Voice loop**: browser mic, STT, debrief agent, speech out; latency logged | ~1.5 h | T1.1–T1.4 | Full spoken debrief on a phone: opening question → story → ≤ 5 questions → two-sentence read-back → correction |
| 2 | **Card**: schema, E/I labels, score in code, follow-up draft, JSON export | ~1 h | T2.1–T2.4 | Card with labels and quotes, score with reasons, NBA, editable follow-up, share links, JSON and session-log download |
| 2b | **Deploy** (not a separate spec step, needed for the phone and the real user) | ~0.25 h | T2.5 | Public HTTPS URL works on Android and iOS |
| 3 | **Harness**: truth generator, five personas, scorer, seeded runs, results table | ~1.5 h build, then runs accumulate over days | T3.1–T3.4 | Report with the 5 metrics vs fixed criteria and the achieved N (free tier: ~5–10 runs/day, ADR-015); misses with seeds |
| 4 | **Real-user test and video** | ~1 h | T4.1 | Spec success criteria (REAL_USER_TEST.md) |
| 5 | **Write the note** | ~0.5 h | T5.1 | `docs/NOTE.md` complete |

The spec puts the harness **before any person uses it** (ADR-014). If time runs short, cut harness polish (the audio subset, extra report views) before cutting the live product or the real-user test.

## External dependencies
| Need | Owner | Blocks |
|---|---|---|
| `GROQ_API_KEY` (free tier, by decision ADR-015) | User | Step 1 live testing, step 3 |
| `api.groq.com` reachable (this cloud session blocks it) or run locally | User | Live calls from this session |
| Vercel access | User | Step 2b |
| A real field rep (target 2) | User | Step 4 |
| A GitHub repo (spec deliverable); Antigravity pushes to it | User / Antigravity | Final delivery |
