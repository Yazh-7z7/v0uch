# Failure log: v0uch

Every observed failure from development, the harness, devices and real users. Real-user problems are logged the same day, word for word (spec). Never delete entries; mark them resolved.

| ID | Date | Source | Seed / session | What happened | Expected | Root cause | Fix / status |
|---|---|---|---|---|---|---|---|
| F-001 | 2026-12-20 | dev | N/A | `console.groq.com` and `api.groq.com` unreachable from the cloud session | Live docs + API verification | Network allowlist | Open: verified via web search; re-verify on the local machine before T1.3 |
| F-002 | 2026-12-20 | dev | N/A | Spec PDF missing at first planning pass | PDF read before planning | Not yet uploaded | **Resolved**: uploaded and stored in `docs/spec/`; all docs rechecked |
| F-003 | 2026-12-20 | spec review | N/A | The spec's example card shows 2/5, but the five criteria applied literally give 3/5 | Consistent example | Ambiguous criterion 1 | **Resolved**: user chose the positive-interest rule (ADR-013) |
| F-004 | 2026-12-20 | user (Mac, T1.3) | N/A | After a 0:10 recording: "Couldn't transcribe that — No connection. Check your signal and try again." | Transcript shown | Browser fetch to `/api/transcribe` threw (no reply from the local server: stopped, crashed, or stale tab). Diagnostics requested from the user | Message fixed in T1.4 ("Couldn't reach the v0uch server…"). **Root cause open** until the user sends terminal/curl output |

## Harness failure table
No runs yet. Format: pattern · persona · field · count · example seeds · fix.
