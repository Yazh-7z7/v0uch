# Tech stack review: v0uch

Verification note (2026-12-20): `console.groq.com` and `api.groq.com` are **blocked** in the cloud session's network allowlist. Provider facts below come from web search over Groq's docs and community posts, not from a live API call. Re-verify on the live docs and with a real key before Phase 2.

Rechecked against the spec PDF, whose last line says: *"Open decision: the stack (speech-to-text, LLM, text-to-speech, and the framework for the voice loop). It gets settled in the next step, before any code is written."* This document is that step.

Verdict key: ✅ keep · ⚠ keep with change · 🔁 recommend replacing · ➕ add

| Layer | Spec default | Verdict | Notes |
|---|---|---|---|
| Framework | Next.js App Router | ✅ | Server route handlers keep keys off the client, and it deploys to Vercel with no config. The single page plus 3 routes is small enough that App Router overhead is acceptable. |
| Language | TypeScript strict | ✅ | Required for a typed card contract. |
| Styling | Tailwind CSS | ✅ | Use v4 (CSS-first config). No component library. A handful of hand-built components is enough. |
| Validation | Zod | ⚠ | Use **Zod v4**: `z.toJSONSchema()` is built in, so a single Zod schema generates the Groq `json_schema` and validates the response. Drop the `zod-to-json-schema` dependency. |
| Recording | MediaRecorder | ⚠ | Keep. **Negotiate the mime type**: Chrome/Android produce `audio/webm;codecs=opus`, iOS Safari produces `audio/mp4`. Upload with a matching filename extension (`.webm` / `.m4a`), since Whisper sniffs by extension. Groq accepts flac, mp3, mp4, mpeg, mpga, m4a, ogg, wav, webm. |
| End-of-speech | Spec: "tuned end-of-speech detection; push-to-talk fallback" | ⚠ | Follow the spec: a **Web Audio energy-based silence detector** (no dependency) with generous phase-specific thresholds (opening story: ≥ 5 s speech, then 2.5 s silence; answers: 1.5 s), a **Done button always visible**, and a push-to-talk toggle. ML VAD libraries are too heavy for a 5–6 h build. |
| STT | Whisper Large v3, configurable to v3 Turbo | ✅ accepted | **`whisper-large-v3` is the default** (ADR-005). Turbo is a pruned decoder and is weaker on non-English. Hindi/Hinglish accuracy matters more than ~200 ms here. Keep Turbo switchable via `STT_MODEL`. **Don't force `language`**: auto-detect handles mixed speech. A forced `hi` tends to transliterate English words into Devanagari. Upload limit is 25 MB (free tier), and 60 s of opus is about 0.5 MB. |
| LLM | Groq `openai/gpt-oss-20b` | ⚠ | Keep as the default. Strict `json_schema` (constrained decoding) is listed as supported for gpt-oss-20b/120b. **Caveats:** (1) streaming and tool use aren't supported with structured outputs, so turns are non-streamed, which fits the turn-based loop; (2) community reports of intermittent `json_validate_failed` 400s mean we need Zod validation plus a retry; (3) 20B Hindi fluency and extraction precision are unproven, so keep `openai/gpt-oss-120b` switchable via `LLM_MODEL` and decide from harness data (a model change would be an ADR, and I'll ask first); (4) use `reasoning_effort: low` for latency. |
| TTS | Browser SpeechSynthesis | ✅ | Keep. It's free with zero latency to first audio. Hindi voices exist on Chrome desktop ("Google हिन्दी"), Android (hi-IN, if the language pack is installed) and iOS ("Lekha"), but **availability varies**. Fall back to on-screen text. iOS needs `speak()` to be first triggered from a user gesture, so we unlock it on Start. Hinglish written in Latin script will be read by an English voice with an accent, which is acceptable. |
| Provider SDK | (unspecified) | ✅ decision | **Plain `fetch`** against Groq's OpenAI-compatible API. Node 22 has native `fetch`/`FormData`/`Blob`. No SDK is needed behind our own port interfaces. |
| Unit tests | (unspecified) | ➕ | **Vitest**: fast, TS-native, no Babel. |
| Lint | (unspecified) | ➕ | ESLint (`next lint` / flat config) plus `tsc --noEmit`. |
| Harness runner | (unspecified) | ➕ | `tsx` script (dev dependency), with output as JSON plus a Markdown report. |
| Rep simulator | Spec: an LLM | ✅ | Same Groq API; `SIM_LLM_MODEL` should be a **different Groq model** from the interviewer so it has its own free quota (chosen once limits are verified with the key); temperature 0; transcripts saved for replay (ADR-007, ADR-015). |
| E2E | (unspecified) | Optional | Playwright is preinstalled in this environment. One smoke test with a fake mic stream if time allows. Not a priority. |
| Deployment | Vercel | ✅ | Request body limit is ~4.5 MB, so the 4 MB `STT_MAX_BYTES` guard stays under it. Functions default to well above our ~5–15 s turn time. HTTPS is automatic (needed for `getUserMedia` on phones). Needs a Vercel account from the user. |
| Database | none | ✅ | Not justified. The session lives on the client and is exported as JSON. |
| Version control | Git + GitHub | ✅ | The local folder is the working copy. **Antigravity commits and pushes**; Claude Code marks features READY TO COMMIT (AGENTS.md §5). |

## Critical risk: Groq free-tier rate limits
Reported free-tier limits (unverified against the live page, and one source claims cuts in Dec 2026):
- `openai/gpt-oss-20b`: ~30 RPM, ~1K requests/day, **~8K tokens/min, ~200K tokens/day**.
- Whisper: ~20 RPM, ~2K requests/day, 7,200 audio-seconds/hour.

Rough estimate: one live debrief is about 7–8 LLM calls × ~3–4K tokens ≈ **25–30K tokens**. That allows only **~6–8 debriefs/day** on the free tier, and the **8K TPM cap can 429 a single turn**. A 200-run harness with an LLM rep simulator (spec) needs roughly 200 × (~6 interviewer + ~6 simulator + 1 card) ≈ **2,600 calls and ~8M tokens**, which is **impossible on the free tier**.

**Decision (ADR-015): free tier.** The harness runs fewer than ~200 runs, accumulated across days with a resumable runner. The simulator runs on a separate Groq model to get its own quota, and results are reported with the achieved N. The live app and the real-user test share the same daily quota, so the harness is paused on test days. Keep the prompts compact and the per-turn context bounded. The harness is throttled by `HARNESS_RPM`.

## Dependencies (installed in T1.1)
Runtime: `next` 16.5, `react`/`react-dom` 19.3, `zod` 4.6, `server-only` (a build-time guard that stops server modules being imported into client code).
Dev: `typescript` **~6.0.3** (see ADR-016), `tailwindcss` + `@tailwindcss/postcss` 4.3, `eslint` 10 + `eslint-config-next` 16.5 (flat config), `vitest` 5, `@types/*`. `tsx` gets added with the harness (T3).
npm prints "ERESOLVE overriding peer dependency" warnings, from eslint-config-next's plugins not yet declaring ESLint 10. Lint runs correctly, and `npm ls` reports no invalid packages.
Nothing else without an entry here.
