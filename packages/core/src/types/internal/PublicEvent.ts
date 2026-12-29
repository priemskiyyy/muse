import type { AnyPublicAnswer } from "src/types/internal/AnyPublicAnswer";
import type { Patch } from "src/types/internal/Patch";

/** One event of a stream, as it goes over the line. The last one is the answer. */
export type PublicEvent =
  ({ status: "writing"; isRestarted: boolean } & Patch) | AnyPublicAnswer;
