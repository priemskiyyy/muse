import { sleep } from "src/mock/internal/sleep";
import type { MockOptions } from "src/types/MockOptions";
import { parseDuration } from "src/utils/internal/parseDuration";

/** Waits for a time, or for whatever the test does. */
export const waitFor = async (time: MockOptions["after"]) => {
  if (typeof time === "string") {
    await sleep(parseDuration(time) ?? 0);
  } else {
    await time;
  }
};
