import { z } from "zod";

type JsonObject = Record<string, unknown>;

/**
 * JSON Schema for strict structured output (Groq/OpenAI strict mode): every object closed
 * (additionalProperties: false) and every property required. Optionality is expressed with null.
 */
export function toStrictJsonSchema(schema: z.ZodType): JsonObject {
  const json = z.toJSONSchema(schema, { target: "draft-7", unrepresentable: "throw" }) as JsonObject;
  delete json.$schema;
  return tighten(json) as JsonObject;
}

function tighten(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(tighten);
  if (!node || typeof node !== "object") return node;
  const out: JsonObject = {};
  for (const [key, value] of Object.entries(node as JsonObject)) out[key] = tighten(value);
  if (out.type === "object" && out.properties && typeof out.properties === "object") {
    out.additionalProperties = false;
    out.required = Object.keys(out.properties as JsonObject);
  }
  return out;
}
