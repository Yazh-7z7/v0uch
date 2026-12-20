# Known limitations: v0uch

## From the spec (stated in the note)
1. **The harness runs on text**, so speech-recognition errors aren't tested. (Optional audio subset if time allows; the real-user test covers it.)
2. **Simulated reps lie less cleverly than real ones.**
3. **A rep can invent evidence** to satisfy the agent. This can't be fully stopped. The harness measures it, and at scale scores would be checked against real outcomes.

## Design limits
4. **Turn-based voice**, not full-duplex. No barge-in and no token streaming (Groq structured outputs don't stream).
5. **End-of-speech detection is a simple energy threshold** (ADR-017). It has only been verified in headless Chromium with a synthetic signal so far. Street noise can delay or trigger stops. The manual Done button and push-to-talk mode are the fallback.
6. **Client-held session, no database.** Refreshing mid-debrief loses the debrief (no `sessionStorage` restore yet). A tampered client could replay history.
7. **Browser TTS varies by phone.** A Hindi voice may be missing (falls back to on-screen text). Romanised Hinglish is read by an English voice. If speech doesn't start within 1.5 s, v0uch skips speaking that line (text stays on screen). On iOS the mic may start listening after v0uch speaks without a tap; if the loudness meter stays flat, auto-stop can't trigger and the rep taps Done.
8. **Whisper on Hinglish** can mix scripts or garble names and numbers ("1.25 lakh"). The read-back step exists to catch this. Very quiet answers may be rejected as silence (ADR-018) and need repeating.
9. **Groq free tier (ADR-015).** About 200K tokens/day on gpt-oss-20b, shared by live use and the harness. That's ~6–8 live debriefs/day, and ~5–10 harness runs/day. The harness will end with **fewer than the spec's ~200 runs**, so its statistics are weaker (rule of three on the achieved N). Per-minute token caps can occasionally make a turn wait or retry.
10. **No auth.** Anyone with the URL can spend API credit. Rotate the key after testing.
11. **LLM simulator runs aren't bit-identical.** The seed fixes the truth and persona, and saved transcripts allow exact re-scoring.

12. **One LLM call per turn does both the questioning and the card update** (ADR-020). If the model mislabels a field mid-interview, the next question may be off; the final card is still grounded in code, and T2.2 re-extracts from the whole transcript.

13. **Grounding checks that a quote exists in what the rep said, not that it supports the field.** A real quote attached to the wrong field would pass. The harness scorer (T3) compares fields against the truth record and will surface this.
14. **The follow-up checks are keyword-based.** They catch "agreed/confirmed/pakka hua" without a customer-backed date, but not every possible overstatement. The rep reviews every draft and sends it themselves.

15. **A rep can relabel anything as Evidence after the debrief** and gain points. Every such field is marked "Edited by you after the debrief" on the card (and will be in the export), so the manager can see it. This is the spec's "a rep can invent evidence" risk in its most direct form.
16. **Retrying a failed final pass keeps the rep's corrections** (only the follow-up draft is taken from the retry); if no corrections were made, the retried card replaces the interview card.

17. **Exports are downloads to the phone**, not stored anywhere (no database by design). The manager receives them only if the rep shares the file. Model names in the export come from server config, not from Groq's response.

18. **The customer-words check is a word list** (said, asked, told, bola, kaha, poocha, कहा…, or quotation marks). A real customer quote phrased unusually can be downgraded to Impression; the card says why and the rep can correct it.
19. **Free-tier rate limits make live debriefs fragile** (F-007): 8K tokens/min means a fast debrief can hit a wait of up to 20 s, or a "try again in N min" message. The Developer tier removes this in practice (ADR-024).

20. **Dark theme only** (ADR-025). There is no light mode; bright sunlight on a phone may make dim text harder to read. Body text contrast is ≥ 6:1 on the brown panels.
21. **The card screen no longer shows v0uch's closing line** ("Your card is ready"); it is still spoken and kept in the conversation and session log.
22. **Visit history lives in this browser only** (ADR-026). Finished cards (customer first name, the rep's quoted words, score, follow-up) are kept in `localStorage`. Anyone with access to the same browser profile can open them; clearing site data deletes them; they don't sync between devices. Use made-up or first-name-only customer references.
23. **Saved visits are read-only.** Corrections are made on the card right after the debrief; reopening a saved visit lets you share or download it, not edit it.

## Questions at 1,000 users (spec, not addressed in this build)
Calibration (does 4/5 close more than 2/5?), gaming (reps rehearse answers; rotate questions, track drift), playbooks per industry, cost and latency at evening peaks, privacy of customer names and data storage, more regional languages.
