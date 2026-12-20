/**
 * Fixed follow-up questions (spec examples), used when the model's own question is rejected by code
 * (it targeted a field already asked or already Evidence). Live test 2026-12-20: without this, a single
 * redundant model question ended the interview after 2 questions. No LLM call, so no extra tokens.
 */
import { askedFields, type DebriefLanguage, type Session } from "./session";
import type { CardField } from "./visitCard";

/** Same order of importance as the prompt: date and who proposed it, people, words of interest, objection, action, promise. */
export const QUESTION_PRIORITY: CardField[] = ["nextStep", "decisionMakers", "interest", "objection", "customerActions", "repPromise"];

const QUESTIONS: Record<CardField, { en: string; hinglish: string; hi: string }> = {
  nextStep: {
    en: "What's the next step, and did they suggest the date, or did you?",
    hinglish: "Next step kya hai, aur date unhone suggest ki ya aapne?",
    hi: "अगला कदम क्या है, और तारीख उन्होंने बताई या आपने?",
  },
  decisionMakers: { en: "Who else is involved in the decision?", hinglish: "Decision mein aur kaun involved hai?", hi: "फ़ैसले में और कौन शामिल है?" },
  interest: { en: "What exactly did they say about it, in their words?", hinglish: "Unhone exactly kya bola, unke words mein?", hi: "उन्होंने ठीक-ठीक क्या कहा, उनके शब्दों में?" },
  objection: { en: "What was their main concern?", hinglish: "Unki main concern kya thi?", hi: "उनकी मुख्य चिंता क्या थी?" },
  customerActions: {
    en: "Did they do anything concrete, like share documents or ask for a quote?",
    hinglish: "Kya unhone kuch concrete kiya, jaise documents share kiye ya quote maanga?",
    hi: "क्या उन्होंने कुछ ठोस किया, जैसे दस्तावेज़ दिए या कोटेशन माँगा?",
  },
  repPromise: { en: "What did you promise them?", hinglish: "Aapne unse kya promise kiya?", hi: "आपने उनसे क्या वादा किया?" },
};

/** The most important field that is neither Evidence nor already asked, with its question; null if none is left. */
export function fallbackQuestion(session: Pick<Session, "turns" | "card">, language: DebriefLanguage): { field: CardField; text: string } | null {
  const asked = new Set(askedFields(session));
  const field = QUESTION_PRIORITY.find((f) => !asked.has(f) && session.card[f].label !== "EVIDENCE");
  return field ? { field, text: QUESTIONS[field][language] } : null;
}
