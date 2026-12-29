import { parseArgs } from "node:util";
import { CommandError } from "src/utils/internal/CommandError";
import { toMessage } from "src/utils/internal/toMessage";

const text = { type: "string" } satisfies { type: "string" };
const flag = { type: "boolean" } satisfies { type: "boolean" };

const KNOWN = {
  most: text,
  times: text,
  "at-once": text,
  seed: text,
  last: text,
  keep: flag,
  again: flag,
  tidy: flag,
  tape: flag,
  show: flag,
  config: text,
  // Not `--env-file`: Node takes that one for itself, wherever it stands.
  env: text,
  json: flag,
  help: flag,
};

/** Whatever stands behind two dashes and is none of ours may be a field of a question, such as `--topic`. */
const findOthers = (args: string[]) => {
  const { tokens } = parseArgs({
    args,
    options: KNOWN,
    allowPositionals: true,
    strict: false,
    tokens: true,
  });

  return tokens.flatMap((token) => {
    if (token.kind !== "option" || Object.hasOwn(KNOWN, token.name)) {
      return [];
    }

    return [token.name];
  });
};

export const readWords = (args: string[]) => {
  try {
    const others = new Set(findOthers(args));

    const { positionals, values } = parseArgs({
      args,
      options: {
        ...Object.fromEntries(Array.from(others, (name) => [name, text])),
        ...KNOWN,
      },
      allowPositionals: true,
    });

    const fields = Object.entries(values).flatMap(
      ([name, value]): [string, string][] => {
        if (!others.has(name) || typeof value !== "string") {
          return [];
        }

        return [[name, value]];
      },
    );

    const { again, keep, last, most, seed, show, tape, tidy, times } = values;

    return {
      words: positionals,
      flags: {
        again,
        "at-once": values["at-once"],
        keep,
        last,
        most,
        seed,
        show,
        tape,
        tidy,
        times,
      },
      fields: Object.fromEntries(fields),
      files: { config: values.config, env: values.env },
      isJson: values.json === true,
      isHelp: values.help === true,
    };
  } catch (error) {
    throw new CommandError(toMessage(error), { cause: error });
  }
};
