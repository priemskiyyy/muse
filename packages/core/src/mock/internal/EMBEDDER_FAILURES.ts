import type { EmbedderFailure } from "src/types/EmbedderFailure";

const ALL: { [How in EmbedderFailure]: How } = {
  "too busy": "too busy",
  offline: "offline",
  broken: "broken",
  silent: "silent",
};

export const EMBEDDER_FAILURES: EmbedderFailure[] = Object.values(ALL);
