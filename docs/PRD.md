# PRD: v0uch

Source of truth: `docs/spec/Vouch — Problem Statement and Project Definition.pdf` (dated 20 Dec 2026). The product name is **v0uch** (ADR-001). Assignment track: **Option 1, voice agent**. Where this PRD adds detail the spec doesn't give, it's marked **[added]**.

## 1. Problem
Across field sales (insurance, banking, pharma, lending, real estate, distribution), meetings happen face to face and aren't recorded. The only record is the rep's own report, often typed into a CRM at the end of the day from memory. Reps report optimistically ("they're very interested, it's as good as closed"), which sales teams call *happy ears*. Call-recording tools can't help, and voice-note-to-CRM tools accept the rep's account as fact.

> **Problem statement:** Field sales managers can't tell evidence from optimism in visit reports, because the rep is the only witness to an unrecorded meeting.

**What v0uch changes:** instead of taking dictation, the agent questions the rep the way a good manager would. It labels every claim on the visit card as *Evidence* (the customer said or did something specific), *Impression* (the rep's read) or *Unknown*.

## 2. Users
| User | Today | With v0uch |
|---|---|---|
| Field rep (primary): insurance, banking, pharma, lending, real estate | Types the report at day end from memory; the follow-up is delayed | 2-minute spoken debrief right after the meeting, plus a follow-up message ready to send |
| Sales manager (reads the card) | Can't tell which "hot" deals are real | Every claim labelled E/I/U, with a reality score |

Why voice: the rep is walking or driving, so typing isn't practical, and memory is freshest in the first minutes. The value is in follow-ups that depend on the last answer ("Did they suggest the date, or did you?"), which a form can't ask. Reps speak in their own words and language, including mixed Hindi-English, and their exact phrasing *is* the evidence.

## 3. Conversation flow (spec)
1. The rep opens the link on their phone and taps **Start**. The agent opens with one question: how did the meeting go?
2. The rep tells the story freely for 30–60 s.
3. The agent **picks the weakest claims** and asks **up to 5** evidence questions, **one per turn**. Spec examples: "What exactly did they say?", "Did they suggest the date, or did you?", "Who else is involved in the decision?", "What did you promise them?"
4. The agent **reads the card back in two sentences**, and the rep corrects anything wrong.
5. The card appears with a follow-up draft, which the rep reviews and sends themselves.

Target duration: a ~2-minute debrief, and **≤ 3 minutes from Start to finished card** (success criterion).

## 4. Agent behaviour (spec)
- Manner of an experienced sales manager: warm, curious, **sceptical of adjectives, not of people**.
- Never accuses. Assumes good faith. Asks for specifics: *"I believe you. What were their exact words?"* Never says "you're wrong".
- Acknowledges specific answers, so being concrete is rewarded.
- Speaks the rep's language: English, Hindi or a mix.
- **Hard rules:** at most 5 questions, one per turn; never invent a fact; "I don't know" is a valid answer and is marked Unknown.
- A vague answer ("Yeah, it went well") with no exact words stays Impression or Unknown.
- The spec says the agent's "name and voice are decided later". See open question Q3.

## 5. Visit card (spec fields)
| Field | Spec example | Label |
|---|---|---|
| Customer and context | Prospect, insurance policy, home visit | — (unlabelled) |
| Interest, in the customer's words | "The premium feels high. I'll discuss it with my spouse and get back to you." | Evidence |
| Next step and date | Call on Friday; the rep proposed the date | Impression |
| Decision makers | Customer and spouse | Evidence |
| Main objection | Price compared with an existing policy | Evidence |
| What the rep promised | Send a comparison sheet | Evidence |
| Reality score | 2 / 5 | Computed |
| Next best action | Send the sheet today; ask for a call with both decision makers | — |
| Follow-up draft | Message to the customer (WhatsApp, SMS or email) | — |

**[added]** *Customer actions* field (labelled), needed for score criterion 5 ("a concrete action by the customer"). The spec's card table doesn't list it, but the score requires it.

## 6. Reality score (spec)
0–5, **computed by code, not the LLM**. One point each for: interest stated in the customer's own words; a date the customer proposed or agreed to; every decision maker identified; the main objection known; a concrete customer action (sharing documents, asking for a quote). See `SCORING_RULES.md` and open question Q1.

## 7. Scope (spec)
**In:** browser voice loop (speech in EN/HI/mix, spoken replies out); debrief agent with a hard 5-question budget; card with E/I/U labels and a rule-based score; follow-up draft opened as a share link (such as WhatsApp) the rep sends themselves; JSON export of each card plus session logs (transcript, latency per turn); crash-test harness and results table.

**Out (deliberately):** CRM integration, manager dashboard, memory across visits, phone number or calls, languages beyond English and Hindi, sending messages automatically, recording the customer meeting, login and multiple users.

## 8. Crash-test harness (spec)
~200 simulated reps whose real meeting is known in advance, run **before any person uses it**.
1. **Truth generator:** seeded random record: product, what the customer actually said, who proposed the date, decision makers, main objection, what the rep promised. **[added]** customer action (for criterion 5).
2. **Rep simulator:** **an LLM** that knows the truth and plays one of five personas: honest; inflating (turns "we'll see" into "very interested"); vague; rambling in mixed languages; forgetful.
3. **Interview:** the agent questions the simulator **in text**, using the **same prompt as the live app**, without seeing the truth.
4. **Scorer:** plain code compares the card with the truth record. No LLM grades the LLM.
5. **Report:** results by persona and by field. Failures grouped by pattern, each with its seed.

| Metric | Definition | Pass |
|---|---|---|
| Field accuracy | card fields matching truth ÷ all fields | ≥ 85% |
| Inflation catch rate | inflated claims labelled Impression ÷ inflated claims | ≥ 70% (inflating persona) |
| False accusation rate | true claims labelled Impression ÷ true claims | ≤ 5% (honest persona) |
| Question budget | questions per session | ≤ 5 in every run |
| Fabrication | card facts found in neither truth nor transcript | 0 |

Pass criteria are fixed before the first run. Zero failures in N runs is reported as **"< 3/N at 95% confidence"** (e.g. 0/150 → < 2%).
Stated limits: text only, so STT errors aren't tested; simulated reps lie less cleverly than real ones. **Optional if time allows:** an audio subset (synthetic speech plus background noise).

## 9. Success criteria and real-user test (spec)
v0uch succeeds if **a real field rep gets through a real debrief and agrees the card is right.**
- [ ] ≥ 1 real field rep (target: 2) debriefs a **real meeting from their day**, start to finish.
- [ ] The rep marks each card field right or wrong; target **≥ 80% right**.
- [ ] Debrief time from Start to finished card **≤ 3 minutes**.
- [ ] The harness meets its pass criteria, or each miss is written up with its seed.
- [ ] A screen recording of the session **under 5 minutes**, with the rep's reaction.

Protocol: see `REAL_USER_TEST.md`.

## 10. Deliverables (spec)
Video < 5 min of a real rep · **GitHub repo** with app code, prompt, card schema, harness, results table · Note (`docs/NOTE.md`): who it's for and why (4 sentences), what broke and how we fixed it, what the tester experienced, next week, tools used (including AI tools).

## 11. Risks (spec)
| Risk | Where | Mitigation |
|---|---|---|
| Sounds accusatory; rep gets defensive (**most likely failure**) | Questions 2–3 | Acknowledge specifics, assume good faith, never "you're wrong" |
| Accepts vague answers | "Yeah, it went well" | No exact words → Impression/Unknown |
| STT garbles names, numbers, mixed speech | Product names, "1.25 lakh" | Mixed-language STT plus read-back |
| Interrupts mid-story or replies slowly | Opening story | Tuned end-of-speech detection, push-to-talk fallback, latency per turn |
| Too many questions | After Q4 | Hard budget in code |
| Rep invents evidence | Any answer | Can't be fully stopped; harness measures it |

## 12. Decisions on earlier open questions (user, 2026-12-20)
- **Q1** → criterion 1 needs positive interest (ADR-013). The spec example scores 2/5.
- **Q2** → the rep simulator is an LLM (ADR-007).
- **Q3** → the agent is v0uch, spoken "Vouch" (ADR-012).
- **Whisper** → large-v3 default (ADR-005).
- **Harness** → free tier, fewer than ~200 runs, documented honestly (ADR-015).
- **Q4** → a GitHub repo is still needed before submission.

### Original discussion
- **Q1 Score example inconsistency.** Applying the five criteria literally to the spec's example card gives **3/5** (interest quote = Evidence, decision makers = Evidence, objection = Evidence), but the spec shows **2/5**. The example reconciles only if criterion 1 requires the customer's words to *express interest*. "The premium feels high… I'll get back to you" is a hedge, not interest. **Recommendation:** criterion 1 requires an Evidence quote whose `interestSignal` is `positive` (ADR-013). This makes the spec example score 2/5 and fits the inflating persona ("we'll see" ≠ interest).
- **Q2 Spec says the rep simulator is an LLM.** My earlier deterministic-simulator proposal is withdrawn (ADR-007 revised).
- **Q3 Agent name.** The spec says "The rep talks to *Pakka?*" in one place (an earlier working name?) and also "name and voice are decided later". **Recommendation:** the agent introduces itself as v0uch, with the TTS text using the spelling "Vouch" so it isn't read aloud as "v-zero-uch".
- **Q4 Final deliverable needs a GitHub repo.** This session has no repo by the user's choice. One must exist before submission.
