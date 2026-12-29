/** What is used of a statement of D1. */
export type D1Statement = {
  bind: (...values: unknown[]) => D1Statement;
  all: () => Promise<{ results: unknown[] }>;
};
