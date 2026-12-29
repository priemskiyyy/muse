import type { DescribedSchema } from "src/types/DescribedSchema";
import type { EmbedOptions } from "src/types/EmbedOptions";
import type { StandardSchema } from "src/types/StandardSchema";
import { prompt } from "src/utils/prompt";
import { say } from "src/utils/say";

const isTexts = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.every((one: unknown) => typeof one === "string");

const NO_TEXTS = "Give a list of texts.";

/** An empty text makes a provider refuse the others, too. */
const Texts: StandardSchema<string[]> = {
  "~standard": {
    version: 1,
    vendor: "muse",
    validate: (value) => {
      if (!isTexts(value)) {
        return { issues: [{ message: NO_TEXTS }] };
      }

      const issues = value.flatMap((text, index) => {
        if (text.trim() === "") {
          return [{ message: "It is empty", path: [index] }];
        }

        return [];
      });

      if (issues.length > 0) {
        return { issues };
      }

      return { value };
    },
  },
};

/** `toModel` has looked at them. */
const Vectors: DescribedSchema = {
  "~standard": {
    version: 1,
    vendor: "muse",
    validate: (value) => ({ value }),
    jsonSchema: { input: () => ({ type: "object" }) },
  },
};

/** Texts that become vectors, as a prompt like all others. */
export const createEmbedPrompt = ({ models, most, timeout }: EmbedOptions) =>
  prompt({
    input: Texts,
    output: Vectors,
    models,
    // It writes nothing.
    maxTokens: 1,
    ...(most === undefined ? {} : { most }),
    ...(timeout === undefined ? {} : { timeout }),
    write: (texts) => texts.map(say),
  });
