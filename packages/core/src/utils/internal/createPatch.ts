import type { Patch } from "src/types/internal/Patch";

/** What changed from one text to the next. An answer grows at its end, so a patch is as long as what is new, and not as the whole answer. */
export const createPatch = (last: string, next: string): Patch => {
  let keep = 0;

  while (keep < last.length && last[keep] === next[keep]) {
    keep += 1;
  }

  return { keep, add: next.slice(keep) };
};
