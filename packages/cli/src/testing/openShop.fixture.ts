import { Muse, prompt } from "@priemskiyyy/muse";
import type { Costs, Price } from "@priemskiyyy/muse";
import { createMemoryCosts, createMockModel } from "@priemskiyyy/muse/mock";
import type { ConfigOptions } from "src/types/ConfigOptions";
import type { Files } from "src/types/internal/Files";
import { config } from "src/utils/config";
import { runCli } from "src/utils/runCli";
import { z } from "zod";

const prompts = {
  fact: prompt({
    input: z.object({
      topic: z.string(),
      long: z.number().optional(),
      tags: z.array(z.string()).optional(),
    }),
    output: z.object({ text: z.string().max(60) }),
    models: ["writer"],
    maxTokens: 100,
    most: { usd: 0.01 },
    write: ({ topic }) => `One fact about ${topic}`,
  }),
  title: prompt({
    input: z.string(),
    output: z.string(),
    models: ["writer", "backup"],
    maxTokens: 100,
    write: (text) => `A title for ${text}`,
  }),
  day: prompt({
    input: z.object({ day: z.date() }),
    output: z.string(),
    models: ["writer"],
    maxTokens: 100,
    write: ({ day }) => `${day.getTime()}`,
  }),
};

type Options = Omit<
  ConfigOptions<{ writer: Writer; backup: Writer }, typeof prompts>,
  "muse"
>;

type Writer = ReturnType<typeof createMockModel>["model"];

/** An app with two models that the test directs, and what somebody sees who types a command there. */
export const openShop = ({
  answer = null,
  costs = createMemoryCosts(),
  price,
  ...options
}: Options & {
  /** What somebody types who is asked, or `null` when nobody is there. */
  answer?: boolean | null;
  costs?: Costs | null;
  price?: Price | null;
} = {}) => {
  const how = price === undefined ? {} : { price };
  const writer = createMockModel(how);
  const backup = createMockModel(how);
  const disk = new Map<string, string>();

  let closed = 0;

  const muse = new Muse({
    models: { writer: writer.model, backup: backup.model },
    prompts,
    costs,
  });

  const shop = config({
    muse,
    ...options,
    close: () => {
      closed += 1;
    },
  });

  // As a file does it: nothing but JSON comes back.
  const read = (name: string) => {
    const text = disk.get(name);
    const value: unknown = text === undefined ? null : JSON.parse(text);

    return value;
  };

  const files: Files = {
    read,
    update: (name, change) => {
      const value = change(read(name));

      disk.set(name, JSON.stringify(value));

      return value;
    },
  };

  /** Types `muse ...`, and says what is on the screen. */
  const typeWith = async (mine: unknown, args: string[]) => {
    const lines: string[] = [];

    const write = (line: string) => {
      lines.push(line);
    };

    const code = await runCli(args, {
      say: write,
      complain: (line) => write(`! ${line}`),
      confirm: async (question) => {
        write(`? ${question}`);

        return answer;
      },
      load: async () => ({ module: { default: mine }, files }),
    });

    return [...lines, `ends with ${code}`];
  };

  return {
    muse,
    writer,
    backup,
    disk,
    files,
    typeWith,
    type: (...args: string[]) => typeWith(shop, args),
    countClosed: () => closed,
  };
};
