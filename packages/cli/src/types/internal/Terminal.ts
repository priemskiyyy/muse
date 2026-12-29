import type { Files } from "src/types/internal/Files";

/** Everything that a command has to do with the world outside. */
export type Terminal = {
  /** A line that was asked for. */
  say: (line: string) => void;
  /** A line about what goes on, or what went wrong. It is never a part of the answer. */
  complain: (line: string) => void;
  /** Waits for a yes. `null` means that nobody is there to say one. */
  confirm: (question: string) => Promise<boolean | null>;
  /** Imports the config of the app: this file, or the `muse.config` of the folder. `env` is a file with what the app reads from its environment. */
  load: (files: {
    config: string | undefined;
    env: string | undefined;
  }) => Promise<{ module: unknown; files: Files }>;
};
