import type { AnyPrompt } from "src/types/AnyPrompt";
import type { AnyTool } from "src/types/AnyTool";
import type { DescribedSchema } from "src/types/DescribedSchema";
import type { Fallible } from "src/types/Fallible";
import type { Model } from "src/types/Model";
import type { Named } from "src/types/internal/Named";
import type { Prepared } from "src/types/internal/Prepared";
import type { PreparedTool } from "src/types/internal/PreparedTool";
import type { PreparedTools } from "src/types/internal/PreparedTools";
import { createShape } from "src/utils/internal/createShape";
import { toTimer } from "src/utils/internal/toTimer";
import { toLimit } from "src/utils/internal/toLimit";
import { MuseError } from "src/utils/MuseError";

const NEXT: Fallible[] = ["invalid", "refused", "unavailable"];
const TIMEOUT = "60s";
const CALLS = 3;
const BYTES = 2_000;

const isCount = (value: number) => Number.isSafeInteger(value) && value >= 0;

/** Reads a prompt once, and refuses what could only fail later, when somebody pays for it. */
export const preparePrompt = (
  name: string,
  prompt: AnyPrompt,
  models: { [name: string]: Model },
): Prepared => {
  const {
    maxTokens,
    models: [first, ...others],
    most,
    next = NEXT,
    output,
    repair = 0,
    timeout = TIMEOUT,
    tools = {},
    calls = CALLS,
    mustLookUp = false,
  } = prompt;

  const refuse = (problem: string, options?: ErrorOptions) =>
    new MuseError("bad prompt", `"${name}" ${problem}`, options);

  const find = (model: string): Named => {
    const found = Object.hasOwn(models, model) ? models[model] : undefined;

    if (found === undefined) {
      throw refuse(
        `asks the model "${model}", which is not in \`models\`, or is there for something else.`,
      );
    }

    return { name: model, model: found };
  };

  const describe = (schema: DescribedSchema, what: string) => {
    try {
      return createShape(schema);
    } catch (cause) {
      throw refuse(
        `has ${what} that cannot say as JSON Schema what it wants, so no model can be told. Zod can since 4.2, and not for a date or a map.`,
        { cause },
      );
    }
  };

  if (name === "then" || name === "toJSON") {
    throw refuse(
      "has the name of a function that JavaScript calls by itself. Take another one.",
    );
  }

  // A `for` begins after the first one. So `mail` with `reply:42` would get what `mail:reply` has kept for `42`.
  if (name.includes(":")) {
    throw refuse(
      'has a ":" in its name, which divides the name from a `for`. Take "_" for it.',
    );
  }

  if (!isCount(maxTokens) || maxTokens === 0) {
    throw refuse(
      "needs `maxTokens`, a whole number. Without it nobody can say what an answer may cost.",
    );
  }

  if (!isCount(repair)) {
    throw refuse(`has \`repair: ${repair}\`, and that is no number of times.`);
  }

  const limit = most === undefined ? null : toLimit(most.usd);

  if (most !== undefined && limit === null) {
    throw refuse(`has \`most: { usd: ${most.usd} }\`, and that is no amount.`);
  }

  const patience = toTimer(timeout);

  if (patience === null) {
    throw refuse(
      `has \`timeout: ${JSON.stringify(timeout)}\`. Write it like "60s", at most 24 days.`,
    );
  }

  const prepareTool = ([key, tool]: [string, AnyTool]): PreparedTool => {
    const { most: { bytes } = { bytes: BYTES } } = tool;

    // What the providers take. Another one is an error of theirs, on the first question.
    if (!/^[\w-]{1,64}$/.test(key)) {
      throw refuse(
        `has a tool "${key}". The name of one has at most 64 letters, digits, "_" and "-".`,
      );
    }

    if (!isCount(bytes) || bytes === 0) {
      throw refuse(
        `has a tool "${key}" with \`most: { bytes: ${bytes} }\`, and that is no length.`,
      );
    }

    return {
      name: key,
      tool,
      bytes,
      shape: describe(tool.input, `a tool "${key}" with an input`),
    };
  };

  const prepareTools = (): PreparedTools | null => {
    const all = Object.entries(tools).map(prepareTool);

    if (all.length === 0 && mustLookUp) {
      throw refuse(
        "has `mustLookUp` and no `tools`, so no answer would ever count.",
      );
    }

    if (all.length === 0) {
      return null;
    }

    const shy = [first, ...others].find(
      (model) => find(model).model.tools !== true,
    );

    if (shy !== undefined) {
      throw refuse(
        `has tools, and the adapter of the model "${shy}" cannot use any.`,
      );
    }

    if (!isCount(calls) || calls === 0) {
      throw refuse(`has \`calls: ${calls}\`, and that is no number of calls.`);
    }

    return {
      all: new Map(all.map((one) => [one.name, one])),
      list: all.map(({ name: own, shape, tool: { about } }) => ({
        name: own,
        about,
        json: shape.json,
      })),
      calls,
      mustLookUp,
    };
  };

  return {
    name,
    prompt,
    models: [find(first), ...others.map(find)],
    shape: describe(output, "an output"),
    tools: prepareTools(),
    most: limit,
    timeout: patience,
    repair,
    next,
  };
};
