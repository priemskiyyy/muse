import type { D1Statement } from "src/types/D1Statement";

/** What is used of D1. `env.DB` fits as it is. */
export type D1 = {
  prepare: (text: string) => D1Statement;
  // A method and not a property: the compiler is strict with the input of a property, and `env.DB` takes only statements that can do more than these. They come from its own `prepare`, so they can.
  batch(statements: D1Statement[]): Promise<{ results: unknown[] }[]>;
};
