import { Schema } from "effect";
import { toSchema } from "src/utils/internal/toSchema";
import { expect, test } from "vitest";
import { z } from "zod";

test("what Zod writes comes through, also a choice, a list and something inside of something", () => {
  const Scene = z.object({
    mood: z.enum(["calm", "wild"]),
    tags: z.array(z.string().max(5)).min(1).describe("What it is about"),
    shot: z.discriminatedUnion("kind", [
      z.object({ kind: z.literal("still"), seconds: z.number().min(1) }),
      z.object({ kind: z.literal("pan"), to: z.email().optional() }),
    ]),
  });

  const { schema } = Schema.toJsonSchemaDocument(
    toSchema(z.toJSONSchema(Scene)),
  );

  expect(schema).toMatchObject({
    type: "object",
    required: ["mood", "tags", "shot"],
    properties: { tags: { type: "array", description: "What it is about" } },
  });
  expect(JSON.stringify(schema)).toContain('"still"');
});

test("an answer that is no object is a mistake of an adapter", () => {
  expect(() => toSchema({ type: "string" })).toThrow(TypeError);
});
