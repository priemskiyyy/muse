import { closeObjects } from "src/utils/internal/closeObjects";
import { expect, test } from "vitest";
import { z } from "zod";

const CLOSED = { additionalProperties: false };

const write = (schema: z.ZodType) =>
  closeObjects({ ...z.toJSONSchema(schema, { io: "input" }) });

test("every object is closed, wherever it stands", () => {
  const json = write(
    z.object({
      one: z.object({ a: z.string() }),
      many: z.array(z.object({ b: z.string() })),
      either: z.union([z.object({ c: z.string() }), z.null()]),
      kind: z.discriminatedUnion("kind", [
        z.object({ kind: z.literal("still") }),
        z.object({ kind: z.literal("pan") }),
      ]),
      named: z.record(z.string(), z.object({ d: z.string() })),
    }),
  );

  expect(json).toMatchObject({
    ...CLOSED,
    properties: {
      one: CLOSED,
      many: { items: CLOSED },
      either: { anyOf: [CLOSED, { type: "null" }] },
      kind: { oneOf: [CLOSED, CLOSED] },
      named: { additionalProperties: CLOSED },
    },
  });
});

test("one that takes any other field stays open, and one that is closed stays closed", () => {
  const { properties } = write(
    z.object({
      loose: z.looseObject({ a: z.string() }),
      strict: z.strictObject({ a: z.string() }),
    }),
  );

  expect(properties).toHaveProperty("loose.additionalProperties", {});
  expect(properties).toHaveProperty("strict.additionalProperties", false);
});

test("a tree is closed where it is described", () => {
  type Tree = { name: string; children: Tree[] };

  const tree: z.ZodType<Tree, Tree> = z.lazy(() =>
    z.object({ name: z.string(), children: z.array(tree) }),
  );

  const { $defs } = write(z.object({ root: tree }));

  expect(Object.values($defs ?? {})).toMatchObject([CLOSED]);
});

test("what two schemas say together is left as it is, or nothing would fit both", () => {
  const json = {
    type: "object",
    properties: {
      both: {
        allOf: [{ properties: { a: {} } }, { properties: { b: {} } }],
      },
    },
  };

  expect(closeObjects(json)).toEqual(json);

  // Some write a reference like this, and that is one schema and not two.
  expect(
    closeObjects({ properties: { one: { allOf: [{ $ref: "#" }] } } }),
  ).toMatchObject(CLOSED);
});

test("a default is data, also when it looks like a schema", () => {
  const { properties } = write(
    z.object({ shape: z.unknown().default({ properties: { a: 1 } }) }),
  );

  expect(properties).toEqual({
    shape: { default: { properties: { a: 1 } } },
  });
});
