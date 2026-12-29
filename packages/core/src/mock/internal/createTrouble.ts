import type { Cost } from "src/types/Cost";
import type { Unavailable } from "src/types/Unavailable";
import { createFree } from "src/utils/internal/createFree";

const LOST: Cost = { usd: null, tokens: null };

/** What an adapter says about a provider in trouble. One that is busy takes nothing, and after the others nobody knows. */
export const createTrouble = {
  "too busy": (): Unavailable => ({
    status: "unavailable",
    because: "too busy",
    again: { in: "60s" },
    cost: createFree(),
  }),
  offline: (): Unavailable => ({
    status: "unavailable",
    because: "offline",
    again: { in: "30s" },
    cost: LOST,
  }),
  broken: (): Unavailable => ({
    status: "unavailable",
    because: "broken",
    again: { in: "30s" },
    cost: LOST,
  }),
};
