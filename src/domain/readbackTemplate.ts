/**
 * Deterministic two-sentence read-back, used only when the model can't produce one
 * (budget forced, or malformed output). Mentions only what is on the card.
 */
import type { DebriefLanguage } from "./session";
import type { WorkingCard } from "./visitCard";

function evidencePhrases(card: WorkingCard): string[] {
  const out: string[] = [];
  if (card.interest.label === "EVIDENCE" && card.interest.quote) out.push(`they said "${card.interest.quote}"`);
  if (card.objection.label === "EVIDENCE" && card.objection.text) out.push(`their main concern is ${card.objection.text}`);
  if (card.decisionMakers.label === "EVIDENCE" && card.decisionMakers.people.length) out.push(`the decision involves ${card.decisionMakers.people.join(" and ")}`);
  if (card.customerActions.label === "EVIDENCE" && card.customerActions.actions.length) out.push(`they did this: ${card.customerActions.actions.join(", ")}`);
  if (card.repPromise.label === "EVIDENCE" && card.repPromise.text) out.push(`you promised to ${card.repPromise.text}`);
  return out;
}

function openPhrases(card: WorkingCard): string[] {
  const out: string[] = [];
  if (card.nextStep.label !== "EVIDENCE") out.push("the next step and date");
  if (card.decisionMakers.label !== "EVIDENCE") out.push("who decides");
  if (card.objection.label !== "EVIDENCE") out.push("their main concern");
  return out;
}

export function templateReadback(card: WorkingCard, language: DebriefLanguage): string {
  const said = evidencePhrases(card);
  const open = openPhrases(card);
  if (language === "en") {
    const first = said.length ? `From what the customer said or did: ${said.join("; ")}.` : "I didn't capture any specific words or actions from the customer.";
    const second = open.length ? `Still your read or unknown: ${open.join(", ")}.` : "Everything important is backed by what they said.";
    return `${first} ${second} Anything I got wrong?`;
  }
  const first = said.length ? `Customer ne jo kaha ya kiya: ${said.join("; ")}.` : "Customer ke exact words ya action abhi tak nahi mile.";
  const second = open.length ? `Abhi bhi aapka andaaza ya unknown: ${open.join(", ")}.` : "Sab kuch unki baaton se backed hai.";
  return `${first} ${second} Kuch galat hai?`;
}
