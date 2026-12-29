import type { Patch } from "src/types/internal/Patch";

/** The text that `createPatch` looked at. */
export const applyPatch = (last: string, { add, keep }: Patch) =>
  `${last.slice(0, keep)}${add}`;
