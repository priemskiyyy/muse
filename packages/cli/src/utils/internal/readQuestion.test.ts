import type { StandardSchema } from "@priemskiyyy/muse";
import { prompt } from "@priemskiyyy/muse";
import { readQuestion } from "src/utils/internal/readQuestion";
import { expect, test } from "vitest";
import { z } from "zod";

/** It checks, and cannot describe itself, as with many older libraries. */
const input: StandardSchema<unknown, unknown> = {
  "~standard": {
    version: 1,
    vendor: "mine",
    validate: (value) => ({ value }),
  },
};

const silent = {
  name: "fact",
  prompt: prompt({
    input,
    output: z.string(),
    models: ["writer"],
    maxTokens: 10,
    write: () => "One fact",
  }),
};

test("a schema that cannot describe itself takes JSON, or a text", () => {
  expect(readQuestion(silent, { text: '{"topic":1}', fields: {} })).toEqual({
    topic: 1,
  });
  expect(readQuestion(silent, { text: "space", fields: {} })).toBe("space");
});

test("it has no flags, and says what to write", () => {
  expect(() =>
    readQuestion(silent, { text: undefined, fields: { topic: "space" } }),
  ).toThrow('muse ask fact "..."');
});

test("a word is a text where only a text belongs, also when it may be missing", () => {
  const mail = {
    name: "mail",
    prompt: prompt({
      input: z.object({
        zip: z.string().nullable(),
        size: z.union([z.string(), z.number()]),
        count: z.int().or(z.string()),
        tags: z.array(z.string()).nullable(),
        any: z.unknown(),
      }),
      output: z.string(),
      models: ["writer"],
      maxTokens: 10,
      write: () => "One mail",
    }),
  };

  const read = (fields: { [name: string]: string }) =>
    readQuestion(mail, { text: undefined, fields });

  expect(read({ zip: "10115", size: "10115", count: "7" })).toEqual({
    zip: "10115",
    size: 10_115,
    count: 7,
  });
  expect(read({ zip: "null", size: "true", count: '"7"' })).toEqual({
    zip: null,
    size: "true",
    count: '"7"',
  });
  expect(read({ tags: '["a"]', any: "42" })).toEqual({ tags: ["a"], any: 42 });
});
