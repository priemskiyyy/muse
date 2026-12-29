import type { D1Statement } from "src/types/D1Statement";

/** What is used of D1. `env.DB` fits as it is. */
export type D1 = {
  prepare: (text: string) => D1Statement;
};
