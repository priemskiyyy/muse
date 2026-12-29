import type { ClientRun } from "@priemskiyyy/muse/client";

/** A client as the hooks see it, whatever its prompts are. Methods, because each prompt has an input of its own, and `usePrompt` has checked that the one of the screen fits. */
export type AnyClient = {
  stream: {
    [name: string]: {
      start(input: unknown): ClientRun<unknown, unknown, boolean>;
    }["start"];
  };
};
