import type {
  AnyPrompt,
  DescribedSchema,
  StandardSchema,
} from "@priemskiyyy/muse";
import { CommandError } from "src/utils/internal/CommandError";
import { isObject } from "src/utils/internal/isObject";
import { listNames } from "src/utils/internal/listNames";

const isDescribed = (schema: StandardSchema): schema is DescribedSchema =>
  "jsonSchema" in schema["~standard"];

/** Says as JSON Schema what the prompt takes, or `null` when the schema cannot say it, as with a date. */
const describe = (schema: StandardSchema): unknown => {
  if (!isDescribed(schema)) {
    return null;
  }

  try {
    return schema["~standard"].jsonSchema.input({ target: "draft-07" });
  } catch {
    // Then somebody has to write JSON.
    return null;
  }
};

/** The types that a JSON Schema allows, also in the parts of a union. */
const listTypes = (schema: unknown): unknown[] => {
  if (!isObject(schema)) {
    return [];
  }

  const { anyOf, oneOf, type } = schema;

  return [
    ...[type].flat(),
    ...[anyOf, oneOf].flat().flatMap((one) => listTypes(one)),
  ];
};

const parse = (word: string) => {
  try {
    const value: unknown = JSON.parse(word);

    return value;
  } catch {
    // The schema says what is wrong with it.
    return word;
  }
};

/** What `parse` makes of a word, in the words of JSON Schema. */
const findTypes = (value: unknown) => {
  if (value === null) {
    return ["null"];
  }

  if (typeof value === "number") {
    return ["number", "integer"];
  }

  if (Array.isArray(value)) {
    return ["array"];
  }

  return [typeof value];
};

/** `42` is a text where only a text belongs, and a number everywhere else. */
const readValue = (word: string, schema: unknown): unknown => {
  const value = parse(word);
  const types = listTypes(schema);

  const isAllowed =
    typeof value !== "string" &&
    findTypes(value).some((type) => types.includes(type));

  if (types.includes("string") && !isAllowed) {
    return word;
  }

  return value;
};

/** Makes the input of a prompt from what somebody typed: one text or JSON, or a flag for each field. */
export const readQuestion = (
  { name, prompt }: { name: string; prompt: AnyPrompt },
  {
    fields,
    text,
  }: { text: string | undefined; fields: { [name: string]: string } },
) => {
  const given = Object.entries(fields);
  const schema = describe(prompt.input);

  if (text !== undefined && given.length > 0) {
    throw new CommandError(
      `a question is one text, or a flag for each field. This one has ${listNames(given.map(([field]) => `--${field}`))}, and a text.`,
    );
  }

  if (text !== undefined) {
    return readValue(text, schema);
  }

  if (!isObject(schema) || !isObject(schema.properties)) {
    throw new CommandError(
      `"${name}" has no fields that it can name. Write the question behind it, as a text or as JSON: muse ask ${name} "..."`,
    );
  }

  const known = new Map(Object.entries(schema.properties));

  return Object.fromEntries(
    given.map(([field, word]) => {
      if (!known.has(field)) {
        throw new CommandError(
          `"${name}" has no --${field}. It has ${listNames([...known.keys()].map((one) => `--${one}`))}.`,
        );
      }

      return [field, readValue(word, known.get(field))];
    }),
  );
};
