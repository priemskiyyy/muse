import { COMMANDS } from "src/commands/commands";
import type { Config } from "src/types/Config";
import type { Answer } from "src/types/internal/Answer";
import type { Command } from "src/types/internal/Command";
import type { Flags } from "src/types/internal/Flags";
import type { Terminal } from "src/types/internal/Terminal";
import { clean } from "src/utils/internal/clean";
import { CommandError } from "src/utils/internal/CommandError";
import { createHelp } from "src/utils/internal/createHelp";
import { listNames } from "src/utils/internal/listNames";
import { readConfig } from "src/utils/internal/readConfig";
import { readWords } from "src/utils/internal/readWords";
import { toJson } from "src/utils/internal/toJson";
import { toMessage } from "src/utils/internal/toMessage";

type Typed = {
  words: string[];
  flags: Flags;
  fields: { [name: string]: string };
};

/** Refuses what this command does not know, instead of doing something else than was asked. */
const checkWords = (
  { flags: known, hasFields = false, usage, words: count }: Command,
  { fields, flags, words }: Typed,
) => {
  const others = [
    ...Object.entries(flags).flatMap(([name, value]) => {
      if (value === undefined || known.some((one) => one === name)) {
        return [];
      }

      return [name];
    }),
    ...(hasFields ? [] : Object.keys(fields)),
  ];

  if (others.length > 0) {
    // Another command has a flag of this name, so a field cannot have it.
    const help = hasFields
      ? "When that is a field of the question, write all of it as JSON"
      : "Write it like this";

    throw new CommandError(
      `there is no ${listNames(others.map((name) => `--${name}`))} here. ${help}: muse ${usage}`,
    );
  }

  if (words.length < count.least || words.length > count.most) {
    throw new CommandError(`write it like this: muse ${usage}`);
  }
};

const say = (
  { lines, value }: Answer,
  { isJson, terminal }: { terminal: Terminal; isJson: boolean },
) => {
  if (isJson) {
    terminal.say(toJson(value));

    return;
  }

  for (const line of lines) {
    terminal.say(clean(line));
  }
};

/** The command has said its answer, and that stays what it is. */
const close = async (config: Config, terminal: Terminal) => {
  try {
    await config.close?.();
  } catch (error) {
    terminal.complain(
      `muse: \`close\` of the config threw ${clean(toMessage(error))}`,
    );
  }
};

const run = async (args: string[], terminal: Terminal) => {
  const { fields, files, flags, isHelp, isJson, words } = readWords(args);
  const [name, ...rest] = words;

  if (isHelp || name === undefined) {
    terminal.say(createHelp());

    return 0;
  }

  const command = COMMANDS.get(name);

  if (command === undefined) {
    throw new CommandError(
      `there is no command "${name}". There is ${listNames([...COMMANDS.keys()])}.`,
    );
  }

  const typed = { words: rest, flags, fields };

  checkWords(command, typed);

  const app = await terminal.load(files);
  const config = readConfig(app.module);

  try {
    const { complain, confirm } = terminal;

    const answer = await command.run({
      config,
      ...typed,
      files: app.files,
      complain,
      confirm,
    });

    say(answer, { terminal, isJson });

    if (answer.isFine) {
      return 0;
    }

    return 1;
  } finally {
    await close(config, terminal);
  }
};

/** Does what somebody typed, and answers with the code that the process ends with: 0 is fine, 1 is something to look at, and 2 is a command that could not run. */
export const runCli = async (args: string[], terminal: Terminal) => {
  try {
    return await run(args, terminal);
  } catch (error) {
    // What Muse says about itself begins with its name already.
    const lines = toMessage(error)
      .replace(/^Muse: /, "")
      .split("\n");

    terminal.complain(`muse: ${lines.map(clean).join("\n")}`);

    return 2;
  }
};
