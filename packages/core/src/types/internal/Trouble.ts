import type { Because } from "src/types/Because";
import type { Duration } from "src/types/Duration";
import type { TooExpensive } from "src/types/TooExpensive";

/** Why there is no good answer, before somebody adds up what it cost. */
export type Trouble =
  | { status: "invalid"; issues: string[] }
  | { status: "refused" }
  | { status: "cut off" }
  | { status: "too expensive"; because: TooExpensive }
  | { status: "unavailable"; because: Because; again: { in: Duration } };
