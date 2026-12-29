import type { AnyPublicAnswer } from "src/types/internal/AnyPublicAnswer";

/** What a client says when the line broke. Whatever was on the screen until then is no answer. */
export const LOST: Extract<AnyPublicAnswer, { status: "unavailable" }> = {
  status: "unavailable",
  again: { in: "3s" },
};
