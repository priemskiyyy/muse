import type { Diagnostic } from "@priemskiyyy/muse";
import { describeCost } from "src/utils/internal/describeCost";
import { formatTime } from "src/utils/internal/formatTime";
import { groupBy } from "src/utils/internal/groupBy";
import { toMiddle } from "src/utils/internal/toMiddle";
import { toPercent } from "src/utils/internal/toPercent";

export const listPrompts = (list: Diagnostic[]) => ({
  columns: ["Prompt", "Asked", "Done", "Kept before", "Cost", "Time"],
  rows: groupBy(list, ({ prompt }) => prompt).map(([prompt, own]) => [
    prompt,
    `${own.length}`,
    toPercent(own.filter(({ status }) => status === "done").length, own.length),
    `${own.filter(({ store }) => store === "found").length}`,
    describeCost(own.map(({ cost }) => cost)),
    formatTime(toMiddle(own.map(({ took }) => took))),
  ]),
});
