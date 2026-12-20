# Architecture: v0uch

## 1. Overview
A turn-based voice loop. The browser records and plays audio. A stateless Next.js server transcribes and runs the interviewer. All business rules (question budget, grounding check, scoring) are deterministic TypeScript in `domain/` and `application/`.

```
 Phone browser                                   Next.js server (Vercel)                     Groq
 ─────────────                                   ───────────────────────                     ────
 [Start] ─► SpeechSynthesis speaks opening
 [Talk] MediaRecorder + silence detector (Done button = manual stop) ─ audio blob ─► POST /api/transcribe ── SpeechToTextProvider ─► Whisper
                                 ◄─ {text, lang, sttMs} ─┘ (audio dropped from memory)
 session state + new transcript ───────────► POST /api/turn
                                               DebriefService.nextTurn()
                                                 ├─ budget check (code) ── if spent → finish
                                                 ├─ LanguageModelProvider ──────────────────► gpt-oss-20b (strict JSON Schema)
                                                 ├─ Zod validate · grounding check (code)
                                                 └─ returns {action: ask|readback|final, utterance, claims}
                                 ◄─ response + llmMs ─┘
 SpeechSynthesis speaks utterance (ttsStartMs measured)
 ... repeat ...
 readback → corrections → POST /api/card ─► CardBuilder (LLM extraction → Zod → grounding → scoring (code) → NBA)
 Card screen: E/I/U claims · score breakdown · editable follow-up · WhatsApp link · JSON export · session log
```

## 2. Layers and folders (planned)
```
src/
  app/                       # Presentation + HTTP boundary
    page.tsx                 # single-screen app
    api/transcribe/route.ts  # multipart audio → transcript
    api/turn/route.ts        # one interview turn
    api/card/route.ts        # final card build
  components/                # UI only: AppShell (hash routes, nav, leave guard, saving to visit history), JourneyBar, DoneScreen, VisitsPage, VisitDetail, HowItWorks, ConfirmDialog, DebriefScreen, Landing, VoiceOrb, CardPreview, ScorePanel, editors; ui/ = Button, Panel, Notice, icons (tokens in app/globals.css)
  client/                    # browser-only adapters + UI state
    useDebriefSession.ts     # UI state machine (reducer), no business rules
    recorder.ts              # MediaRecorder wrapper (mime negotiation, duration)
    endOfSpeech.ts           # pure silence detector over amplitude frames (unit-tested)
    tts.ts                   # BrowserTextToSpeech (voice selection, fallbacks)
  application/
    ports.ts                 # SpeechToTextProvider, LanguageModelProvider, TextToSpeechProvider
    debrief/DebriefService.ts# orchestration: budget, phase transitions, retries
    card/CardBuilder.ts      # final extraction → card
  domain/                    # pure, framework-free, 100% unit-tested
    visitCard.ts             # Zod schemas + types (single source; JSON Schema derived via z.toJSONSchema)
    session.ts               # Session, Turn, Phase, LatencyRecord
    questionBudget.ts        # MAX=5 enforcement
    grounding.ts             # verify quotes appear in transcript; downgrade if not
    scoring.ts               # reality score 0–5 + explanations
    nextBestAction.ts        # rule-based NBA from missing criteria
    export.ts                # JSON export, WhatsApp URL, session log
  providers/groq/            # GroqWhisperSTT, GroqChatLLM (fetch-based, OpenAI-compatible)
  prompts/                   # interviewer.v2.ts, cardBuilder.v2.ts (+ PROMPT_VERSION)
  server/config.ts           # Zod-validated env
harness/                     # truth generator, LLM rep simulator (5 personas), runner, code scorer, report
tests/                       # Vitest unit tests mirror src/domain + application
```
Dependency rule: `app → application → domain`. `providers` implement `application/ports`. `domain` has no I/O.

## 3. Statelessness and session state
There's no database. The client holds the `Session` (turns, transcripts, claims, latencies) and sends it with each `/api/turn` call. The server **re-derives** the question count from the submitted turns rather than trusting a counter, then enforces the budget. That's sufficient for a single-user demo. A modified client could replay history, which is accepted (ADR-004). The session log lives in memory and in `sessionStorage`, and is downloadable as JSON.

## 4. Interview state machine (client UI)
```
idle → greeting(speaking) → awaitingInitial(listening/ready) → transcribing → thinking
     → asking(speaking) → awaitingAnswer → transcribing → thinking → … (≤5 questions)
     → readback(speaking) → awaitingCorrection → transcribing → thinking → final
any → error(recoverable: retry same step) ; final is terminal (no further questions)
```
Phases on the server: `INITIAL_ACCOUNT → QUESTIONING → READBACK → CORRECTION → FINAL`.

## 5. Turn contract (LLM structured output, per turn)
```ts
{
  claims: Claim[]               // incremental extraction, each with classification + sourceQuote
  decision: "ask" | "readback"  // model's suggestion; code may override to "readback"
  question?: { text: string; targetField: CardField; language: "en"|"hi"|"hinglish" }
  acknowledgement: string       // short, specific
}
```
Code rules applied after validation:
- `questionsAsked >= MAX` → force `readback`.
- If `targetField` is already EVIDENCE-established, drop the question (no redundant asks). If no other gap remains, go to `readback`.
- Read-back is two sentences (spec). The correction turn doesn't count toward the 5 questions.
- Claims whose `sourceQuote` isn't found in the transcript are downgraded. EVIDENCE becomes UNKNOWN and is flagged `ungrounded`.

## 6. Latency instrumentation
Per turn: `recordMs` (MediaRecorder start→stop), `endOfSpeech` (auto | manual), `uploadAndSttMs` (client round-trip) and `sttMs` (server-measured provider call), `llmMs` (server), `ttsStartMs` (speak() → `onstart`), `totalMs` (stop recording → TTS start). Stored in `Session.turns[i].latency`. Per session: `debriefDurationMs` (Start → card shown), against the spec's ≤ 3 min target.

## 7. Error handling
| Failure | Behaviour |
|---|---|
| Mic permission denied | Explain how to enable it, offer the typed-answer fallback |
| Unsupported MediaRecorder / mime | Detect at start, show supported browsers, typed fallback |
| Silence detector stops too early | Rep taps "Continue" to append a new recording to the same turn; thresholds logged |
| Empty / <0.5 s recording or empty transcript | "I didn't catch that", re-record the same turn (no budget consumed) |
| STT/LLM network or 5xx/429 | Retry with backoff (server, max 2), then a user-visible retry button; session preserved |
| Malformed LLM JSON | Zod fails → retry once → fallback: skip to readback with the claims so far |
| TTS unavailable / no Hindi voice | Show the text prominently; continue without audio |

## 8. Security and privacy
Keys are server-only. Audio is processed in memory and never written to disk or logs. Server logs contain no transcripts by default. No analytics. The WhatsApp link opens the user's app with prefilled text only.
