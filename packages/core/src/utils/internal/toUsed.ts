import type { Cost } from "src/types/Cost";
import { toMicro } from "src/utils/internal/toMicro";

/** What counts against a limit, in whole millionths of a dollar. When nobody knows the cost, it was the worst. */
export const toUsed = ({ usd }: Cost, worst: number) => {
  if (usd === null) {
    return worst;
  }

  return toMicro(usd);
};
