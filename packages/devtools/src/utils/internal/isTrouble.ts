import type { Diagnostic } from "@priemskiyyy/muse";
import { HINTS } from "src/utils/internal/HINTS";

/** Whether somebody should look at it, although it may have ended well: a second model costs money and time. */
export const isTrouble = ({ attempts, costs, status, store }: Diagnostic) =>
  HINTS[status].tone === "bad" ||
  costs === "broken" ||
  store === "broken" ||
  attempts.some((one) => one.status !== "said" && one.status !== "stopped");
