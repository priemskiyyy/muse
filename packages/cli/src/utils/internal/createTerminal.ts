import { existsSync } from "node:fs";
import nodeModule from "node:module";
import path from "node:path";
import { createInterface } from "node:readline";
import type { Readable, Writable } from "node:stream";
import { pathToFileURL } from "node:url";
import type { Screen } from "src/types/internal/Screen";
import type { Terminal } from "src/types/internal/Terminal";
import { CommandError } from "src/utils/internal/CommandError";
import { createFiles } from "src/utils/internal/createFiles";
import { createResolve } from "src/utils/internal/createResolve";
import { readAliases } from "src/utils/internal/readAliases";
import { toMessage } from "src/utils/internal/toMessage";

const NAMES = ["ts", "mts", "js", "mjs"].map((end) => `muse.config.${end}`);

const findConfig = (folder: string, wanted: string | undefined) => {
  if (wanted === undefined) {
    return NAMES.map((name) => path.join(folder, name)).find(existsSync);
  }

  return [path.resolve(folder, wanted)].find(existsSync);
};

/** Adds what stands in this file. What the environment has already stays, as with Node itself. */
const readEnvironment = (folder: string, file: string) => {
  try {
    process.loadEnvFile(path.resolve(folder, file));
  } catch (error) {
    throw new CommandError(`${file} cannot be read: ${toMessage(error)}`, {
      cause: error,
    });
  }
};

const load: (folder: string) => Terminal["load"] =
  (folder) =>
  async ({ config: wanted, env }) => {
    const file = findConfig(folder, wanted);

    if (file === undefined) {
      throw new CommandError(
        `there is no ${wanted ?? "muse.config.ts"} in this folder. \`muse --help\` shows one.`,
      );
    }

    if (env !== undefined) {
      readEnvironment(folder, env);
    }

    const home = path.dirname(file);

    // Bun reads the paths of a tsconfig itself. It has no `registerHooks`, so not even its name may be imported there.
    if (process.versions.bun === undefined) {
      nodeModule.registerHooks({ resolve: createResolve(readAliases(home)) });
    }

    try {
      const module: unknown = await import(pathToFileURL(file).href);

      return { module, files: createFiles(home) };
    } catch (error) {
      throw new CommandError(
        `${path.basename(file)} cannot be loaded: ${toMessage(error)}\nIf it misses what stands in a file, name it: --env .env\nIf your app needs more than Node to run, such as tsx, say so: NODE_OPTIONS="--import tsx" npx muse ...`,
        { cause: error },
      );
    }
  };

/** Waits for a word. Whoever leaves, with Ctrl-D or Ctrl-C, has not said yes. */
const ask = (
  question: string,
  streams: { input: Readable; output: Writable },
) =>
  new Promise<boolean>((resolve) => {
    // The question stands beside the answer, so that a program that reads the answer gets nothing else.
    const lines = createInterface(streams);

    let isSure = false;

    lines.on("line", (word) => {
      isSure = /^y(?:es)?$/i.test(word.trim());
      lines.close();
    });

    lines.on("close", () => {
      resolve(isSure);
    });

    lines.setPrompt(`${question} [y/N] `);
    lines.prompt();
  });

/** The real terminal, and the app in this folder. */
export const createTerminal = (
  folder: string,
  { input, isAttended, output, problems }: Screen,
): Terminal => ({
  say: (line) => {
    output.write(`${line}\n`);
  },
  complain: (line) => {
    problems.write(`${line}\n`);
  },
  confirm: async (question) => {
    if (!isAttended) {
      return null;
    }

    return ask(question, { input, output: problems });
  },
  load: load(folder),
});
