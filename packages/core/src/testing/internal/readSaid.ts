import type { Said } from "src/types/Said";

/** What an adapter said, in one word or two. */
export const readSaid = (said: Said) => {
  if (said.status === "unavailable") {
    return `${said.status}: ${said.because}`;
  }

  return said.status;
};
