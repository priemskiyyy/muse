import { createTape } from "@priemskiyyy/muse/testing";
import type { TapeLine } from "@priemskiyyy/muse/testing";

/** What is in the file of a tape. One that is not there has no lines. */
export const parseTape = (value: unknown): TapeLine[] => {
  if (value === null) {
    return [];
  }

  return createTape(value).lines();
};
