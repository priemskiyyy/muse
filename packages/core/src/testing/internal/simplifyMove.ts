import type { Move } from "src/types/internal/Move";

/** The same move without its delay, or without its failure. */
export const simplifyMove = ({ after, fail }: Move): Move[] => [
  ...(after === null ? [] : [{ fail, after: null }]),
  ...(fail === null ? [] : [{ fail: null, after }]),
];
