import type { Stopped } from "src/types/Stopped";
import { createFree } from "src/utils/internal/createFree";

/** What somebody hears who left before anything was paid for them. */
export const createStopped = (): Stopped => ({
  status: "stopped",
  cost: createFree(),
  attempts: [],
});
