/**
 * Grounding check (ADR-009): an EVIDENCE field must carry a quote the rep actually said.
 * Code-level backstop for "never invent a fact", independent of the prompt.
 */
import { CARD_FIELDS, clearFieldValues, type CardFlags, type WorkingCard } from "./visitCard";

/** Lowercase, Unicode-normalise, drop punctuation (keeping letters/marks/digits of any script), collapse spaces. */
export function normaliseForMatch(input: string): string {
  return input
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\u200c\u200d]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

const MIN_QUOTE_TOKENS = 2;

/**
 * True if the quote appears in the transcript: as a normalised substring, or with every token present in order
 * inside a window at most 1.5× the quote length (tolerates a dropped filler word like "um" or "na").
 */
export function isGrounded(quote: string | null | undefined, transcript: string): boolean {
  if (!quote) return false;
  const q = normaliseForMatch(quote);
  const t = normaliseForMatch(transcript);
  const qTokens = q.split(" ").filter(Boolean);
  if (qTokens.length < MIN_QUOTE_TOKENS) return false;
  if (` ${t} `.includes(` ${q} `)) return true;

  const tTokens = t.split(" ");
  const maxWindow = Math.ceil(qTokens.length * 1.5);
  for (let start = 0; start < tTokens.length; start++) {
    if (tTokens[start] !== qTokens[0]) continue;
    let qi = 1;
    for (let ti = start + 1; ti < tTokens.length && ti - start < maxWindow && qi < qTokens.length; ti++) {
      if (tTokens[ti] === qTokens[qi]) qi++;
    }
    if (qi === qTokens.length) return true;
  }
  return false;
}

/**
 * Enforce card invariants against the rep's own words:
 *  - EVIDENCE without a grounded quote → UNKNOWN, values cleared, flagged "ungrounded".
 *  - UNKNOWN → values cleared (no placeholders).
 * Returns a new card plus flags; never mutates the input.
 */
export function enforceGrounding(card: WorkingCard, repTranscript: string, previousFlags: CardFlags = {}): { card: WorkingCard; flags: CardFlags } {
  const next = structuredClone(card);
  const flags: CardFlags = structuredClone(previousFlags);
  for (const field of CARD_FIELDS) {
    const f = next[field];
    if (f.label === "EVIDENCE" && !isGrounded(f.sourceQuote, repTranscript)) {
      next[field].label = "UNKNOWN";
      clearFieldValues(next, field);
      flags[field] = [...new Set([...(flags[field] ?? []), "ungrounded" as const])];
    } else if (f.label === "UNKNOWN") {
      clearFieldValues(next, field);
    }
  }
  return { card: next, flags };
}
