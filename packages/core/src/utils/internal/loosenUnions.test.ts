import { loosenUnions } from "src/utils/internal/loosenUnions";
import { expect, test } from "vitest";
import { z } from "zod";

const describe = (schema: z.ZodType) => {
  const { $schema: _, ...json } = z.toJSONSchema(schema, {
    target: "draft-07",
  });

  return json;
};

const way = z.discriminatedUnion("by", [
  z.object({ by: z.literal("foot"), minutes: z.int() }),
  z.object({ by: z.literal("train"), line: z.string() }),
]);

test("a union says `anyOf`, wherever it stands", () => {
  const trip = z.object({ first: way, others: z.array(z.object({ way })) });
  const json = describe(trip);
  const text = JSON.stringify(json);

  expect(text.match(/"oneOf"/g)).toHaveLength(2);
  expect(loosenUnions(json)).toEqual(
    JSON.parse(text.replaceAll('"oneOf"', '"anyOf"')),
  );
});

test("a field with that name stays, and so does whatever has both", () => {
  const named = describe(z.object({ oneOf: z.string() }));
  const both = { oneOf: [{ const: 1 }], anyOf: [{ type: "number" }] };

  expect(loosenUnions(named)).toEqual(named);
  expect(loosenUnions(both)).toEqual(both);
});
