import { z } from "zod";
import { languageSchema } from "@/domain/session";
import { workingCardSchema } from "@/domain/visitCard";

/** What the card-builder LLM returns. Validated with Zod even under strict JSON Schema. No score: code computes it. */
export const cardBuilderOutputSchema = z.object({
  card: workingCardSchema,
  language: languageSchema,
  followUp: z.string().max(2_000),
});
export type CardBuilderOutput = z.infer<typeof cardBuilderOutputSchema>;
