import { FAILURES } from "src/mock/internal/FAILURES";

/** One that lies about its price breaks a budget, and it says so. A silent one takes a whole timeout. */
export const HONEST = FAILURES.filter(
  (how) => how !== "dearer than it said" && how !== "silent",
);
