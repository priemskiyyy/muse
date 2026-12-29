import type { Diagnostic } from "@priemskiyyy/muse";
import { describeAttempt } from "src/utils/internal/describeAttempt";
import { describeCost } from "src/utils/internal/describeCost";
import { formatTime } from "src/utils/internal/formatTime";
import { groupBy } from "src/utils/internal/groupBy";
import { toMiddle } from "src/utils/internal/toMiddle";
import { toPercent } from "src/utils/internal/toPercent";

/** One row for every model: how often it had an answer, and what went wrong when it had none. */
export const listModels = (list: Diagnostic[]) => {
  const attempts = list.flatMap((one) => one.attempts);

  return {
    columns: ["Model", "Attempts", "Good", "Trouble", "Cost", "Time"],
    rows: groupBy(attempts, ({ model }) => model).map(([model, own]) => {
      const others = own.filter(({ status }) => status !== "said");

      return [
        model,
        `${own.length}`,
        toPercent(own.length - others.length, own.length),
        groupBy(others, describeAttempt)
          .map(([what, those]) => `${what} ×${those.length}`)
          .join(", "),
        describeCost(own.map(({ cost }) => cost)),
        formatTime(toMiddle(own.map(({ took }) => took))),
      ];
    }),
  };
};
