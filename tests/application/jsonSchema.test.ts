import { describe, expect, it } from "vitest";
import { correctionOutputSchema, interviewerOutputSchema } from "@/application/debrief/agentOutput";
import { toStrictJsonSchema } from "@/application/jsonSchema";

type Node = Record<string, unknown>;
function objects(node: unknown, out: Node[] = []): Node[] {
  if (Array.isArray(node)) node.forEach((n) => objects(n, out));
  else if (node && typeof node === "object") {
    const n = node as Node;
    if (n.type === "object") out.push(n);
    Object.values(n).forEach((v) => objects(v, out));
  }
  return out;
}

describe("toStrictJsonSchema (Groq strict mode requirements)", () => {
  it.each([["interviewer", interviewerOutputSchema], ["correction", correctionOutputSchema]])("%s: every object is closed and lists all properties as required", (_n, schema) => {
    const json = toStrictJsonSchema(schema);
    expect(json.$schema).toBeUndefined();
    const objs = objects(json);
    expect(objs.length).toBeGreaterThan(5);
    for (const o of objs) {
      expect(o.additionalProperties).toBe(false);
      expect([...(o.required as string[])].sort()).toEqual(Object.keys(o.properties as Node).sort());
    }
  });

  it("stays small enough to send every turn", () => {
    expect(JSON.stringify(toStrictJsonSchema(interviewerOutputSchema)).length).toBeLessThan(8_000);
  });
});

describe("card-builder schema", () => {
  it("is strict-mode compatible", async () => {
    const { cardBuilderOutputSchema } = await import("@/application/card/cardBuilderOutput");
    const json = toStrictJsonSchema(cardBuilderOutputSchema);
    for (const o of objects(json)) {
      expect(o.additionalProperties).toBe(false);
      expect([...(o.required as string[])].sort()).toEqual(Object.keys(o.properties as Node).sort());
    }
  });
});
