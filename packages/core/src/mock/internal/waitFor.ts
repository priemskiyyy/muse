import { sleep } from "src/mock/internal/sleep";
import type { MockOptions } from "src/types/MockOptions";
import { toTimer } from "src/utils/internal/toTimer";

/** Waits for a time, or for whatever the test does. */
export const waitFor = async (time: MockOptions["after"]) => {
  if (typeof time === "string") {
    await sleep(toTimer(time) ?? 0);
  } else {
    await time;
  }
};
