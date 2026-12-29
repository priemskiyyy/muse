import type { Cost } from "src/types/Cost";

/** What nobody was asked for. It is another object every time, because the owner of an answer may write into it. */
export const createFree = (): Cost => ({ usd: 0, tokens: { in: 0, out: 0 } });
