import {
  array,
  assert,
  boolean,
  constant,
  constantFrom,
  dictionary,
  integer,
  letrec,
  oneof,
  property,
  string,
  tuple,
} from "fast-check";
import { toStrictJsonSchema } from "openai/lib/transform";
import type { DescribedSchema } from "src/types/DescribedSchema";
import { createShape } from "src/utils/internal/createShape";
import { expect, test } from "vitest";
import { z } from "zod";

/** Throws when OpenAI would refuse the schema, and gives back what its own SDK would send. */
const checkForOpenAi = (json: unknown): unknown =>
  Reflect.apply(toStrictJsonSchema, undefined, [json]);

/** OpenAI takes an `allOf` around one single schema away, which says the same. */
const unwrapSingle = (json: unknown) => {
  const value: unknown = JSON.parse(
    JSON.stringify(json).replaceAll(/"allOf":\[\{("\$ref":"[^"]*")\}\]/g, "$1"),
  );

  return value;
};

const node: z.ZodType = z.lazy(() =>
  z.object({ name: z.string().optional(), kids: z.array(node) }),
);

const way = z.discriminatedUnion("by", [
  z.object({ by: z.literal("foot"), minutes: z.int().optional() }),
  z.object({ by: z.literal("train"), line: z.string().nullable() }),
]);

test.each<[string, DescribedSchema]>([
  ["a field that may be missing", z.object({ note: z.string().optional() })],
  ["one with a default", z.object({ note: z.string().default("none") })],
  ["one that may be both", z.object({ note: z.string().nullish() })],
  ["an object that may be missing", z.object({ way: way.optional() })],
  ["a union", z.object({ ways: z.array(way), last: way.nullable() })],
  ["nothing but a union", way],
  ["a tree", z.object({ root: node.optional() })],
  ["nothing but a tree", node],
  ["a schema with a name", z.object({ a: way.meta({ id: "Way" }), b: way })],
  ["one word of three", z.enum(["a", "b", "c"])],
  [
    "every kind of limit",
    z.object({
      title: z.string().min(1).max(80),
      slug: z.string().regex(/^[a-z-]+$/),
      mail: z.email(),
      day: z.iso.date(),
      stars: z.int().min(1).max(5),
      price: z.number().positive().multipleOf(0.01),
      tags: z.array(z.string().default("new")).min(1).max(4),
    }),
  ],
])("OpenAI itself has nothing to change in %s", (_, schema) => {
  const { json } = createShape(schema);

  expect(checkForOpenAi(json)).toEqual(unwrapSingle(json));
  expect(JSON.stringify(json)).not.toContain('"default"');
});

/** A schema, a value that it takes, and how a model has to write that value. */
type Sample = { schema: z.ZodType; value: unknown; written: unknown };

type Field = [Sample, "needed" | "there" | "missing"];

const leaf = oneof(
  string().map((value) => ({ schema: z.string(), value })),
  integer().map((value) => ({ schema: z.int(), value })),
  boolean().map((value) => ({ schema: z.boolean(), value })),
  constantFrom("a", "b").map((value) => ({
    schema: z.enum(["a", "b"]),
    value,
  })),
  constantFrom("a", null).map((value) => ({
    schema: z.enum(["a", "b"]).nullable(),
    value,
  })),
  constantFrom("a", null).map((value) => ({
    schema: z.literal(["a", null]),
    value,
  })),
  constant({ schema: z.null(), value: null }),
  constant({ schema: z.literal(null), value: null }),
).map(({ schema, value }): Sample => ({ schema, value, written: value }));

/** An object of these fields. With a `kind` it is one of several. */
const toObject = (fields: Field[], kind?: string): Sample => {
  const start = kind === undefined ? {} : { kind };
  const shape: { [name: string]: z.ZodType } = {};
  const value: { [name: string]: unknown } = { ...start };
  const written: { [name: string]: unknown } = { ...start };

  for (const [index, [field, state]] of fields.entries()) {
    const name = `f${index}`;

    const isMissing = state === "missing";

    shape[name] = state === "needed" ? field.schema : field.schema.optional();
    written[name] = isMissing ? null : field.written;

    if (!isMissing) {
      value[name] = field.value;
    }

    // Where the schema takes `null` itself, that is what it says.
    if (isMissing && field.schema.safeParse(null).success) {
      value[name] = null;
    }
  }

  const known = kind === undefined ? {} : { kind: z.literal(kind) };

  return { schema: z.object({ ...known, ...shape }), value, written };
};

/** What is never meant, and has the names of the one that is. */
const other = z.object({
  kind: z.literal("other"),
  f0: z.string().optional(),
  f1: z.int().nullable(),
  f2: z.array(z.string()).optional(),
});

const { sample } = letrec<{ sample: Sample; fields: Field[] }>((tie) => ({
  fields: array(
    tuple(tie("sample"), constantFrom("needed", "there", "missing")),
    { maxLength: 4 },
  ),
  sample: oneof(
    { maxDepth: 4, withCrossShrink: true },
    leaf,
    tie("fields").map((fields) => toObject(fields)),
    tie("sample").map(({ schema, value, written }) => ({
      schema: z.array(schema),
      value: [value, value],
      written: [written, written],
    })),
    tuple(tie("sample"), tie("sample")).map(([a, b]) => ({
      schema: z.tuple([a.schema, b.schema]),
      value: [a.value, b.value],
      written: [a.written, b.written],
    })),
    tuple(tie("sample"), dictionary(string(), boolean())).map(
      ([{ schema, value, written }, names]) => {
        const fill = (one: unknown) =>
          Object.fromEntries(Object.keys(names).map((name) => [name, one]));

        return {
          schema: z.record(z.string(), schema),
          value: fill(value),
          written: fill(written),
        };
      },
    ),
    tuple(tie("fields"), boolean()).map(([fields, isFirst]) => {
      const said = toObject(fields, "said");
      const variants = isFirst ? [said.schema, other] : [other, said.schema];

      return { ...said, schema: z.union(variants) };
    }),
  ),
}));

test("whatever fits a schema comes out as it was, with every missing field written as `null`", () => {
  assert(
    property(sample, ({ schema, value, written }) => {
      const { json, unwrap } = createShape(z.object({ it: schema }));

      expect(unwrap({ it: written })).toEqual({ it: value });
      expect(unwrap({ it: value })).toEqual({ it: value });
      expect(schema.safeParse(value).success).toBe(true);

      // A model that is held to the schema has to be able to write it.
      expect(z.fromJSONSchema(json).safeParse({ it: written }).success).toBe(
        true,
      );
    }),
    { numRuns: 300 },
  );
});

test("a missing field of a tree is missing at every depth", () => {
  const { unwrap } = createShape(
    z.object({ root: node.describe("The first one.").optional() }),
  );

  expect(
    unwrap({
      root: {
        name: null,
        kids: [{ name: "a", kids: [{ name: null, kids: [] }] }],
      },
    }),
  ).toEqual({ root: { kids: [{ name: "a", kids: [{ kids: [] }] }] } });
  expect(unwrap({ root: null })).toEqual({});
});

test("a word that is not whole yet tells which one of several it is", () => {
  const { unwrap } = createShape(z.object({ way }));

  expect(unwrap({ way: { minutes: null, by: "fo" } })).toEqual({
    way: { by: "fo" },
  });
  expect(unwrap({ way: { line: null, by: "tr" } })).toEqual({
    way: { line: null, by: "tr" },
  });
});

test("a value tells which one of several it is, when the names do not", () => {
  const { unwrap } = createShape(
    z.object({
      it: z.union([
        z.object({ size: z.string(), note: z.string().optional() }),
        z.object({ size: z.number(), note: z.string().nullable() }),
      ]),
    }),
  );

  expect(unwrap({ it: { size: "m", note: null } })).toEqual({
    it: { size: "m" },
  });
  expect(unwrap({ it: { size: 3, note: null } })).toEqual({
    it: { size: 3, note: null },
  });
});

test("nothing is missing in a list either, which goes into an object for the model", () => {
  const { unwrap } = createShape(
    z.array(z.object({ note: z.string().optional() })),
  );

  expect(unwrap({ value: [{ note: null }, { note: "a" }] })).toEqual([
    {},
    { note: "a" },
  ]);
});

test("a schema may have a name with a slash and a tilde in it", () => {
  const { unwrap } = createShape({
    "~standard": {
      version: 1,
      vendor: "test",
      validate: (value) => ({ value }),
      jsonSchema: {
        input: () => ({
          type: "object",
          properties: { it: { $ref: "#/definitions/a~1b~0c" } },
          definitions: {
            "a/b~c": {
              type: "object",
              properties: { note: { type: "string" } },
            },
          },
        }),
      },
    },
  });

  expect(unwrap({ it: { note: null } })).toEqual({ it: {} });
});

test("a value that fits nothing stays as it is, so that the schema can say what is wrong", () => {
  const { unwrap } = createShape(z.object({ way }));

  expect(unwrap({ way: { by: "boat", minutes: null } })).toEqual({
    way: { by: "boat", minutes: null },
  });
  expect(unwrap(["a"])).toEqual(["a"]);
});
