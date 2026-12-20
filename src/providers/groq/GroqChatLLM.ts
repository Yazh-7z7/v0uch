import { ProviderError } from "@/application/errors";
import type { LanguageModelProvider, StructuredCompletionRequest, StructuredCompletionResult } from "@/application/ports";
import { groqPostJson, type GroqHttpOptions } from "./http";

export interface GroqChatOptions extends GroqHttpOptions {
  model: string;
  temperature: number;
  reasoningEffort: "low" | "medium" | "high";
  maxCompletionTokens: number;
  strictSchema: boolean;
}

/** Groq chat completions with JSON Schema structured output, behind the LanguageModelProvider port. */
export class GroqChatLLM implements LanguageModelProvider {
  constructor(private readonly options: GroqChatOptions) {}

  async completeStructured(request: StructuredCompletionRequest): Promise<StructuredCompletionResult> {
    const started = performance.now();
    const raw = (await groqPostJson(this.options, "/chat/completions", {
      model: this.options.model,
      messages: request.messages,
      temperature: this.options.temperature,
      reasoning_effort: this.options.reasoningEffort,
      max_completion_tokens: this.options.maxCompletionTokens,
      response_format: {
        type: "json_schema",
        json_schema: { name: request.jsonSchema.name, schema: request.jsonSchema.schema, strict: this.options.strictSchema },
      },
    })) as { choices?: Array<{ message?: { content?: unknown }; finish_reason?: string }>; model?: string };
    const latencyMs = Math.round(performance.now() - started);

    const choice = raw.choices?.[0];
    if (choice?.finish_reason === "length") {
      throw new ProviderError("bad-response", "The model ran out of tokens before finishing its answer.");
    }
    const content = choice?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
      throw new ProviderError("bad-response", "The model returned an empty answer.");
    }
    try {
      return { data: JSON.parse(content) as unknown, latencyMs, model: raw.model ?? this.options.model };
    } catch {
      throw new ProviderError("bad-response", "The model's answer wasn't valid JSON.");
    }
  }
}
