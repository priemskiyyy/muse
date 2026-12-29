import type { Duration } from "src/types/Duration";
import type { Failure } from "src/types/Failure";

/** What the next model does that somebody asks. `null` is a good answer. */
export type Move = { fail: Failure | null; after: Duration | null };
