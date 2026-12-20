/**
 * Speech out (browser SpeechSynthesis) behind the TextToSpeechProvider port (ADR-007, ADR-012).
 * Text is always shown on screen too, so a missing or silent voice never blocks the debrief.
 */
import type { TextToSpeechProvider } from "@/application/ports";
import type { DebriefLanguage } from "@/domain/session";

/** The brand is written "v0uch" but must be pronounced "Vouch" (ADR-012). */
export function spokenText(text: string): string {
  return text.replace(/v0uch/gi, "Vouch");
}

const DEVANAGARI = /[\u0900-\u097F]/;

/** Ordered BCP-47 preferences. Romanised Hinglish reads best with an Indian-English voice. */
export function voicePreferences(language: DebriefLanguage, text: string): string[] {
  if (DEVANAGARI.test(text) || language === "hi") return ["hi-IN", "hi", "en-IN", "en-GB", "en-US", "en"];
  return ["en-IN", "en-GB", "en-US", "en"];
}

export interface VoiceLike {
  lang: string;
  name: string;
  localService?: boolean;
}

export function pickVoice<V extends VoiceLike>(voices: readonly V[], language: DebriefLanguage, text: string): V | null {
  const norm = (l: string) => l.replace("_", "-").toLowerCase();
  for (const pref of voicePreferences(language, text)) {
    const p = pref.toLowerCase();
    const matches = voices.filter((v) => (p.includes("-") ? norm(v.lang) === p : norm(v.lang).split("-")[0] === p));
    if (matches.length) return matches.find((v) => v.localService) ?? matches[0]!;
  }
  return null;
}

/** Chrome cuts utterances off after ~15 s, so speak sentence by sentence. */
export function splitForSpeech(text: string, maxChars = 220): string[] {
  const sentences = text.match(/[^.?!।]+[.?!।]*\s*/g)?.map((s) => s.trim()).filter(Boolean) ?? [];
  const chunks: string[] = [];
  for (const s of sentences) {
    const last = chunks[chunks.length - 1];
    if (last && last.length + s.length + 1 <= maxChars) chunks[chunks.length - 1] = `${last} ${s}`;
    else chunks.push(s);
  }
  return chunks.length ? chunks : [text.trim()].filter(Boolean);
}

const START_TIMEOUT_MS = 1_500;

export class BrowserTTS implements TextToSpeechProvider {
  private muted = false;

  isAvailable(): boolean {
    return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.cancel();
  }

  /** Call inside the Start tap: iOS only lets speech play after a gesture has spoken once. */
  unlock(): void {
    if (!this.isAvailable()) return;
    const u = new SpeechSynthesisUtterance(" ");
    u.volume = 0;
    window.speechSynthesis.speak(u);
    window.speechSynthesis.getVoices(); // kicks off async voice loading in Chrome
  }

  cancel(): void {
    if (this.isAvailable()) window.speechSynthesis.cancel();
  }

  async speak(text: string, language: DebriefLanguage): Promise<{ startedAfterMs: number; done: Promise<void> }> {
    const begun = performance.now();
    if (this.muted || !this.isAvailable() || !text.trim()) return { startedAfterMs: 0, done: Promise.resolve() };

    const synth = window.speechSynthesis;
    synth.cancel(); // clear anything stuck in the queue
    const voices = await loadVoices();
    const spoken = spokenText(text);
    const voice = pickVoice(voices, language, spoken);
    const chunks = splitForSpeech(spoken);

    let resolveStart!: (ms: number) => void;
    const started = new Promise<number>((r) => (resolveStart = r));
    const done = new Promise<void>((resolveDone) => {
      chunks.forEach((chunk, i) => {
        const u = new SpeechSynthesisUtterance(chunk);
        if (voice) u.voice = voice as SpeechSynthesisVoice;
        u.lang = voice?.lang ?? (language === "hi" ? "hi-IN" : "en-IN");
        u.rate = 1;
        if (i === 0) u.onstart = () => resolveStart(Math.round(performance.now() - begun));
        if (i === chunks.length - 1) {
          u.onend = () => resolveDone();
          u.onerror = () => resolveDone();
        } else {
          u.onerror = () => resolveDone();
        }
        synth.speak(u);
      });
    });

    // Some browsers never fire onstart (no voice, blocked autoplay). Don't hang the debrief on it.
    const timedOut = new Promise<number>((r) => setTimeout(() => r(-1), START_TIMEOUT_MS));
    const startedAfterMs = await Promise.race([started, timedOut]);
    if (startedAfterMs < 0) {
      synth.cancel();
      return { startedAfterMs: Math.round(performance.now() - begun), done: Promise.resolve() };
    }
    return { startedAfterMs, done };
  }
}

let waitedForVoices = false;

/** Voices load asynchronously in Chrome. Wait for them once per page, not on every line. */
function loadVoices(timeoutMs = 1_000): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  if (now.length || waitedForVoices) return Promise.resolve(now);
  waitedForVoices = true;
  return new Promise((resolve) => {
    const finish = () => resolve(synth.getVoices());
    synth.addEventListener("voiceschanged", finish, { once: true });
    setTimeout(finish, timeoutMs);
  });
}
