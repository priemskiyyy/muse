/** A request that brought no answer. `status` is `null` when it reached nobody, and `code` says then what `fetch` threw. */
export type Loss = {
  status: number | null;
  retryAfter?: string | null;
  code?: string;
};
