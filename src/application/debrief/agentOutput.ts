/** Structured outputs the interviewer LLM must return. Validated with Zod even under strict JSON Schema. */
import { z } from "zod";
import { languageSchema } from "@/domain/session";
import { cardFieldSchema, workingCardSchema } from "@/domain/visitCard";

export const interviewerOutputSchema = z.object({
  card: workingCardSchema,
  language: languageSchema,
  acknowledgement: z.string().max(400),
  decision: z.enum(["ask", "readback"]),
  question: z.object({ text: z.string().max(400), targetField: cardFieldSchema }).nullable(),
  readback: z.string().max(1000).nullable(),
});
export type InterviewerOutput = z.infer<typeof interviewerOutputSchema>;

export const correctionOutputSchema = z.object({
  card: workingCardSchema,
  language: languageSchema,
  closing: z.string().max(400),
});
export type CorrectionOutput = z.infer<typeof correctionOutputSchema>;
