import { DUST } from "src/utils/internal/DUST";
import { isAmount } from "src/utils/internal/isAmount";
import { MICRO } from "src/utils/internal/MICRO";

/** Whole millionths of a dollar, rounded down, because a limit is a limit. `null` when it is no amount. */
export const toLimit = (usd: number) => {
  if (!isAmount(usd)) {
    return null;
  }

  return Math.floor(usd * MICRO + DUST);
};
