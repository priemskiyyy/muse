import { DUST } from "src/utils/internal/DUST";
import { MICRO } from "src/utils/internal/MICRO";

/** Whole millionths of a dollar, rounded up, because money is never guessed down. */
export const toMicro = (usd: number) =>
  Math.max(0, Math.ceil(usd * MICRO - DUST));
