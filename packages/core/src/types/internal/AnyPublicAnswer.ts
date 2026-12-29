import type { PublicAnswer } from "src/types/PublicAnswer";
import type { PublicStopped } from "src/types/PublicStopped";

/** Everything that a server can tell a stranger about any prompt. */
export type AnyPublicAnswer = PublicAnswer<unknown, true> | PublicStopped;
