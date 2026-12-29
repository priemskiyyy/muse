import { dropUnread } from "src/utils/internal/dropUnread";
import { expect, test } from "vitest";
import { z } from "zod";

const read = async (schema: z.ZodType, given: unknown) =>
  dropUnread(schema, { given, read: await schema.parseAsync(given) });

test("a field that the schema passes over is gone, however deep it is", async () => {
  const schema = z.object({
    topic: z.string(),
    style: z.object({ mood: z.string() }),
    words: z.array(z.object({ text: z.string() })),
  });

  const given = {
    topic: "space",
    style: { mood: "calm" },
    words: [{ text: "Moon" }, { text: "Mars" }],
  };

  expect(
    await read(schema, {
      ...given,
      extra: 1,
      style: { ...given.style, extra: 2 },
      words: given.words.map((word) => ({ ...word, extra: 3 })),
    }),
  ).toEqual(given);
});

test("what the schema adds is not there, so a new default is no other input", async () => {
  const schema = z.object({
    topic: z.string(),
    language: z.string().default("en"),
  });

  expect(await read(schema, { topic: "space", extra: 1 })).toEqual({
    topic: "space",
  });
});

test.each<[string, z.ZodType, unknown]>([
  [
    "a field with another name",
    z.object({ a: z.string() }).transform(({ a }) => ({ b: a })),
    { a: "space" },
  ],
  [
    "a field that says something and is optional",
    z
      .object({ a: z.string().optional() })
      .transform(({ a }) => ({ b: a ?? "nothing" })),
    { a: "space" },
  ],
  ["any field", z.looseObject({ a: z.string() }), { a: "space", extra: 1 }],
  [
    "a field that becomes a map",
    z
      .object({ a: z.string().optional() })
      .transform(({ a }) => ({ b: new Map([[a, 1]]) })),
    { a: "space" },
  ],
  ["a text that becomes a number", z.string().transform(Number), "42"],
  ["a list that becomes a text", z.array(z.string()).transform(String), ["a"]],
])("%s stays", async (_, schema, given) => {
  expect(await read(schema, given)).toEqual(given);
});
