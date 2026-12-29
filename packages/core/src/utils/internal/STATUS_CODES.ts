import type { AnyPublicAnswer } from "src/types/internal/AnyPublicAnswer";

/** The HTTP status of every answer. A new one does not compile before it has its own. */
export const STATUS_CODES: { [Status in AnyPublicAnswer["status"]]: number } = {
  done: 200,
  "bad input": 400,
  "too expensive": 402,
  running: 409,
  refused: 422,
  // Nobody hears this one, because they have left. It is for the log of a proxy.
  stopped: 499,
  invalid: 502,
  "cut off": 502,
  unavailable: 503,
};
