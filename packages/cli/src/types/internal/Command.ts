import type { Config } from "src/types/Config";
import type { Answer } from "src/types/internal/Answer";
import type { Files } from "src/types/internal/Files";
import type { Flags } from "src/types/internal/Flags";
import type { Terminal } from "src/types/internal/Terminal";

export type Command = {
  usage: string;
  about: string;
  /** How few words it takes, and how many. */
  words: { least: number; most: number };
  flags: (keyof Flags)[];
  /** `true` when every other flag is a field of a question. */
  hasFields?: boolean;
  run: (
    given: {
      config: Config;
      words: string[];
      flags: Flags;
      fields: { [name: string]: string };
      files: Files;
    } & Pick<Terminal, "complain" | "confirm">,
  ) => Promise<Answer>;
};
