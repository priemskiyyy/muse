import type { Cost } from "@priemskiyyy/muse";
import { formatUsd } from "src/utils/internal/formatUsd";

/** `$0.0012`, or `$0.0012 and 2 unknown`. A sum that leaves some out has to say so. */
export const describeCost = (costs: Cost[]) => {
  const known = formatUsd(costs.reduce((sum, { usd }) => sum + (usd ?? 0), 0));
  const unknown = costs.filter(({ usd }) => usd === null).length;

  if (unknown === 0) {
    return known;
  }

  return `${known} and ${unknown} unknown`;
};
