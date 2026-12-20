/**
 * "Interest in the customer's own words" (spec criterion 1) needs words or an action of the CUSTOMER,
 * not the rep's summary. Live test (2026-12-20): the model labelled "she loved the plan" as EVIDENCE,
 * which is exactly the spec's example of an Impression. This code backstop requires the supporting
 * text to report speech or an action ("she said…", "unhone bola…", "he asked for…").
 */
import type { CardFlags, WorkingCard } from "./visitCard";

/** Reported speech / action markers in English, romanised Hindi and Devanagari. */
const REPORTED =
  /\b(said|says|say|saying|told|tells|tell|asked|asks|ask|mentioned|replied|wrote|messaged|texted|emailed|called|quoted|words were|exact words|in (her|his|their) words|bola|boli|bole|bolte|kaha|kahi|kahe|kehti|kehte|poocha|puchha|puchi|bataya|batayi|likha|maanga|manga)\b|[“”"]|बोला|बोली|बोले|कहा|कही|पूछा|बताया|लिखा|मांगा/i;

export function reportsCustomerWords(text: string | null): boolean {
  return !!text && REPORTED.test(text);
}

/** Downgrade EVIDENCE interest that doesn't report the customer's words to IMPRESSION (+ flag). Pure; returns new objects. */
export function enforceCustomerWords(card: WorkingCard, flags: CardFlags): { card: WorkingCard; flags: CardFlags } {
  const i = card.interest;
  if (i.label !== "EVIDENCE" || reportsCustomerWords(i.sourceQuote) || reportsCustomerWords(i.quote)) return { card, flags };
  const f = flags.interest ?? [];
  return {
    card: { ...card, interest: { ...i, label: "IMPRESSION" } },
    flags: { ...flags, interest: f.includes("notCustomerWords") ? f : [...f, "notCustomerWords"] },
  };
}
