import type { Cost } from "src/types/Cost";
import { isAmount } from "src/utils/internal/isAmount";

/** A cost as an adapter gives it. Whatever is no amount is unknown. */
export const readCost = ({ usd, tokens }: Cost): Cost => ({
  usd: isAmount(usd) ? usd : null,
  tokens: isAmount(tokens?.in) && isAmount(tokens?.out) ? tokens : null,
});
