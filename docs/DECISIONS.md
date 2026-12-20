# Decision log (ADRs): v0uch

Format: context → decision → alternatives → trade-offs. Status: **Proposed** (awaiting user approval) / **Accepted** / **Superseded**. Rechecked against the spec PDF on 2026-12-20.

## ADR-001 Product name "v0uch"
**Accepted.** The user renamed "Vouch" to **v0uch**. It's used in docs, the UI, the package name and prompts. The spec PDF keeps its original filename. Spoken text uses "Vouch" so TTS doesn't say "v zero uch" (see ADR-012).

## ADR-002 End-of-speech detection with a manual stop (push-to-talk fallback)
**Proposed, revised to follow the spec.** The spec's mitigation for "interrupts the rep mid-story" is *tuned end-of-speech detection plus a push-to-talk fallback*. Decision: a client-side energy-based silence detector (Web Audio `AnalyserNode`, no extra dependency) with generous, phase-specific thresholds: **~2.5 s silence for the opening story** (never before 5 s of speech) and **~1.5 s for answers**. A large **"Done" button is always visible** to stop manually, and a settings toggle switches to pure push-to-talk. Alternatives: push-to-talk only (my earlier proposal; simpler, but deviates from the spec), or a provider/ML VAD (extra dependency, too much for a 5–6 h build). Trade-off: thresholds need tuning on a real phone outdoors; these are logged per turn.

## ADR-003 Groq for STT and LLM via plain fetch behind ports
**Proposed.** Ports: `SpeechToTextProvider`, `LanguageModelProvider`, `TextToSpeechProvider`. Groq adapters use `fetch` (OpenAI-compatible). Alternatives: `groq-sdk` or Vercel AI SDK (more dependencies, no gain). Trade-off: ~60 lines of HTTP and retry code.

## ADR-004 No database; client-held session, server re-derives the budget
**Proposed.** The spec excludes login and multiple users. The client posts the session each turn, and the server counts prior agent questions from the turns. Trade-off: a tampered client could replay history, which is acceptable for a 1–2 person test.

## ADR-005 Whisper large-v3 default (Turbo switchable)
**Accepted (user, 2026-12-20).** The master instructions say "initially configurable to use Turbo", and the spec's risk table stresses mixed Hindi-English and numbers like "1.25 lakh". large-v3 is more accurate on Hindi. Latency difference for ≤ 60 s clips is small. Switch via `STT_MODEL`.

## ADR-006 gpt-oss-20b with strict JSON Schema, Zod re-validation, one retry
**Proposed.** If harness results or Hindi quality fall short, I'll propose `gpt-oss-120b` with numbers and ask before switching.

## ADR-007 Rep simulator is an LLM (spec), made replayable
**Proposed, revised.** The spec says explicitly: *"Rep simulator: an LLM that knows the truth and plays one of five personas."* My earlier template-based proposal is **withdrawn**. Decision: the simulator uses the same Groq LLM (configurable `SIM_LLM_MODEL`) with a persona prompt plus the truth record, at temperature 0. The truth record and persona are generated from the seed, so they're exactly reproducible. LLM text isn't guaranteed bit-identical, so **every run's full transcript is saved in `runs.jsonl`**, and `--replay <seed>` re-scores or re-runs from the saved transcript. Each inflating/vague claim is tagged by the simulator in a hidden structured field (`disclosures[]`: field, truthful | inflated | vague | forgotten). That gives the code-only scorer ground truth for the inflation and false-accusation metrics. Trade-off: about 2× token cost. See ADR-015 for how the free tier constrains this.

## ADR-008 Scoring predicates require grounded EVIDENCE
**Proposed.** A criterion scores only when its supporting card field is labelled EVIDENCE and grounded (ADR-009). Impressions never score.

## ADR-009 Grounding check in code
**Proposed.** Every EVIDENCE field's `sourceQuote` must appear in the rep's transcript after normalisation (case, punctuation, whitespace, Unicode NFC). Ungrounded EVIDENCE is downgraded to UNKNOWN and flagged `ungrounded`. This is the code backstop for "never invent a fact" and for the 0-fabrication metric.

## ADR-010 Next best action is rule-based
**Accepted (T2.1).** Composition: (a) if the rep promised something, "{promise} today"; then (b) the template for the first unmet criterion in priority 2 → 3 → 4 → 1 → 5. For criterion 2 with two or more known decision makers, the template is "ask for a call with both/all decision makers", which reproduces the spec example ("Send the sheet today; ask for a call with both decision makers"). Exact templates: SCORING_RULES.md. The LLM only writes the follow-up draft. Alternative: let the LLM write the NBA (rejected: not testable, can drift from the score).

## ADR-011 Corrections: one spoken correction turn, plus inline edits
**Accepted (T1.4 spoken correction, T2.3 inline edits).** After the two-sentence read-back, the rep speaks a correction. This is one extraction pass and doesn't count toward the 5 questions. The rep can also edit fields and the follow-up inline. Edits are flagged `editedByRep`, and the score is recomputed in code.

## ADR-012 Agent's spoken identity
**Accepted (user, 2026-12-20).** The spec says the agent's name and voice are "decided later" and mentions "Pakka?" once. Decision: the agent calls itself v0uch, and every TTS string spells it "Vouch". Browser voices: en-IN or hi-IN where available.

## ADR-013 Criterion 1 requires positive interest in the customer's own words
**Accepted (user, 2026-12-20).** Applied literally, the spec's example card scores 3/5, but the spec shows 2/5. It reconciles if the interest quote must express interest. Decision: the extractor returns `interest.signal ∈ {positive, neutral_or_hedge, negative}` alongside the verbatim quote (the LLM extracts a fact), and **code** awards the point only for EVIDENCE + grounded + `positive`. A golden test reproduces the spec example at exactly 2/5. Alternative: the literal reading (example → 3/5; any customer quote scores).

## ADR-014 Build order follows the spec, keeping live-product priority
**Proposed.** The spec puts the harness "before any person uses it". Order: voice loop → card + exports → deploy → harness (basic, 200 runs) → real-user test → note. The deploy happens before the harness so the URL is ready, but the real person tests only after a harness run. The time budget follows the spec's 5–6 h build plan.

## ADR-015 Harness runs on the Groq free tier with fewer runs
**Accepted (user, 2026-12-20).** The user chose the free tier over a paid plan, accepting fewer runs than the spec's ~200.
- **Budget reality** (reported free limits, verify on a real key): gpt-oss-20b ≈ 8K tokens/min and ≈ 200K tokens/day, **shared with live use** because limits are per organisation and per model. One harness run ≈ 6 interviewer calls + 1 card call ≈ **20K tokens on gpt-oss-20b**, plus about the same again for the simulator. If both run on gpt-oss-20b, that's **~5 runs/day**.
- **Mitigation 1:** run the simulator on a **different Groq model** (`SIM_LLM_MODEL`), since limits are per model and the simulator is still an LLM, as the spec requires. The interviewer must stay on gpt-oss-20b (same prompt and model as live). That gives roughly **~10 runs/day**. The candidate model is chosen once its free limits are verified with the real key.
- **Mitigation 2:** a **resumable runner**. Seeds are fixed in advance (`HARNESS_BASE_SEED + i`); the runner stops cleanly before the daily budget runs out and continues from the next unfinished seed later. Runs accumulate across days toward the target, with the persona mix balanced at every point.
- **Mitigation 3:** `reasoning_effort: low`, compact prompts, and a TPM-aware throttle (wait on `retry-after` and the `x-ratelimit-*` headers).
- **Protect the real-user test:** don't run the harness on the day of the real-user test.
- **Reporting:** the report states the achieved N per persona next to the spec's ~200, and uses the rule of three on the achieved N (e.g. 0 fabrications in 40 runs → "< 7.5% at 95% confidence"). The note says plainly that fewer runs were made than the spec intended, and why.
- **Alternatives rejected:** a paid tier (the user's choice); a scripted simulator (deviates from the spec).

## ADR-016 Pin TypeScript ~6.0
**Accepted (T1.1).** TypeScript 7.1 is the npm `latest`, but `eslint-config-next@16.5` declares `typescript >=4.8.4 <6.1.0`. Rather than forcing installs (`--legacy-peer-deps`), we pin `~6.0.3`, the newest compatible version. Revisit when eslint-config-next supports TS 7.

## ADR-017 End-of-speech detector design
**Accepted (T1.2).** RMS loudness frames every 50 ms from a Web Audio `AnalyserNode`. An adaptive noise floor (EMA over quiet frames only) sets the speech threshold at max(0.015, floor × 2.5). Phase defaults: opening = 5 s of voiced time before any pause can end it, then 2.5 s silence; answer = 0.8 s voiced, then 1.5 s silence; 120 s cap. With no speech at all it never auto-stops (it waits rather than cutting off). The browser's own `noiseSuppression`/`echoCancellation`/`autoGainControl` are enabled. Alternatives: ML VAD (e.g. a WASM model): better in noise but a heavy dependency, deferred unless real-phone tests show false stops. Thresholds live in `END_OF_SPEECH_DEFAULTS`; recordings report `stoppedBy` (manual / silence / max-duration) for tuning.

## ADR-018 Reject Whisper output that is probably silence
**Accepted (T1.3).** Whisper can produce text from silence ("Thank you.", "Thanks for watching"). We request `verbose_json` and treat a turn as empty when even its most speech-like segment has `no_speech_prob > 0.8`, or the text is blank. The rep is asked to repeat (no question is used up). Alternative: a hallucination phrase blocklist (brittle, language-specific). Trade-off: a very quiet real answer might be rejected; the rep just repeats it.

## ADR-019 Change packs instead of full-folder bundles
**Accepted (user, 2026-12-20).** Unpacking the whole folder each time was confusing. From T1.3, each feature ships as `v0uch-<ticket>-changes.zip` (only new and changed files, with paths) plus an ADD / REPLACE / DELETE list. Antigravity records commit hashes in `docs/COMMITS.md`, which Claude never edits, so HANDOFF updates never overwrite them.

## ADR-020 One structured LLM call per interview turn; prompt as a TS module
**Accepted (Claude, T1.4).** Each rep answer triggers one `gpt-oss-20b` call returning the updated working card *and* the next move (one question with its target field, or the read-back). Alternatives: separate extract-then-ask calls (2× tokens and latency on a free tier); asking without a card (code couldn't drop redundant questions or check grounding mid-interview). Code owns every hard rule: the 5-question cap is re-derived from turns; questions about fields already asked or already EVIDENCE are replaced by a template read-back; question sentences inside the acknowledgement are stripped so exactly one question is spoken; schema-invalid output is retried once, then the template read-back is used; ungrounded EVIDENCE becomes UNKNOWN. The prompt lives in `src/prompts/interviewer.v1.ts` (a string constant) rather than `.md`, so the Vercel serverless bundle needs no file-system reads; it is still a separate, versioned, documented asset (`PROMPT_VERSION`).

## ADR-021 Speech out: browser SpeechSynthesis with bounded waiting
**Accepted (Claude, T1.4).** Voice order: Devanagari text or Hindi → hi-IN, then en-IN; otherwise en-IN → en-GB → en-US. "v0uch" is spoken "Vouch". Text is split into sentences (Chrome cuts long utterances). A silent utterance is spoken inside the Start tap to unlock iOS audio. If speech hasn't started after 1.5 s, the line is skipped (it's on screen), so a missing voice adds at most ~1.5 s per turn. A "Speak aloud" switch turns voice off. After v0uch finishes speaking, listening starts automatically; "Type instead" and "Say it again" are always available.

## ADR-022 Final card: one extraction pass, code guards, score computed client-side
**Accepted (Claude, T2.2).** When the debrief is final, the client calls `/api/card` while the closing line is spoken. One `gpt-oss-20b` call reads the whole conversation (including the correction) and returns the final card fields and a follow-up draft. Code then: re-applies grounding; checks the draft (empty, > 600 chars, placeholders like `[Name]`, or commitment words without a customer-backed next step) and swaps in a template written from Evidence + the promise if it fails; if the model output is unusable twice, keeps the interview's (already grounded) working card. The reality score and NBA are computed by the same domain functions wherever the card is shown (now in the browser; T2.4 export will embed them), so they always match the card on screen, including after rep edits (T2.3). Alternatives: reuse the interview card only (cheaper, but the spec asks for extraction after the conversation and the interview card can lag the correction); server-side score (adds a round trip on every edit).

## ADR-023 Code guards from the first live run: customer-words check and fallback questions
**Accepted (Claude, T2.5).** Live gpt-oss-20b labelled "She loved the plan" as interest EVIDENCE (F-005) and a redundant question ended the interview after 2 questions (F-006). Decision: (1) prompts move to `interviewer.v2` / `cardBuilder.v2` with explicit IMPRESSION examples; (2) code guard `enforceCustomerWords` (domain, pure): interest labelled EVIDENCE must report the customer's words or action (said/asked/told/bola/kaha/poocha/कहा… or quotation marks), else it becomes IMPRESSION with flag `notCustomerWords` and earns no point; (3) a redundant model question is replaced by a fixed question about the highest-priority open field (next step → decision makers → interest → objection → actions → promise) in the rep's language, and the read-back happens only when every field is asked or Evidence. Alternatives: prompt-only fix (the model already ignored the rule once); a second LLM check (doubles tokens on a free tier). Trade-off: the customer-words check is a word list, so an unusual phrasing of a real customer quote can be downgraded; the rep can correct it on the card, and it shows a reason.

## ADR-024 Token budget and rate-limit handling on Groq
**Accepted (Claude, T2.5). User decision 2026-12-20: stay on the free tier** for live use too; mitigations below are the whole answer, and debriefs must be spaced out (see HANDOFF). The free tier allows 8K tokens/min on gpt-oss-20b, and Groq counts the reserved output budget toward it. Decision: `LLM_MAX_COMPLETION_TOKENS` default 1500 (observed outputs are well under 1K); on 429 wait for `retry-after` up to 20 s, otherwise fail fast with a plain "try again in about N min"; the final card call auto-retries once after 15 s. Recommendation: Groq **Developer tier** (pay-as-you-go) for live use and the real-user test; estimated cost is under one US cent per debrief. Alternatives: smaller prompts (already compact), a different model (changes the validated stack).

## ADR-025 Web-first dark UI with one token set (T2.6)
**Accepted (user direction, Claude implementation).** The user asked for a premium dark interface (inspired by, not copied from, sisyphuslabs.ai), with the palette black `#000000`, dark brown `#1D150F`, brown `#392815`, cream `#DDD7C2`, and for the app to be **web first**. Decision: all colours, fonts and motion live as Tailwind 4 `@theme` tokens in `src/app/globals.css`; components use token classes only (`bg-surface`, `border-line`, `text-cream`…). Two accents outside the four colours are kept on purpose: amber for Impression (so it is distinct from cream Evidence by colour *and* outline shape) and a warm red for errors; tan marks "v0uch is speaking". Fonts: Geist and Geist Mono via `next/font/google` (self-hosted at build, no runtime request to Google). Layout: wide screens get two columns (landing: pitch + start panel; interview: conversation + live conversation log; card: sticky score and next action + the card); below `lg` it stacks with the Start button above the fold. A design canvas with the four screens lives as a Claude artifact (link in HANDOFF). Alternatives: a component library (adds weight, fights the brand), a light theme (user asked for dark). Trade-offs: no light mode; the voice bars follow the real mic level, so a silent mic visibly shows flat bars (intended).
