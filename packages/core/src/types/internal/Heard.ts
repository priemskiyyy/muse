import type { Cost } from "src/types/Cost";
import type { Said } from "src/types/Said";
import type { TooExpensive } from "src/types/TooExpensive";

/** What came of asking a model once. */
export type Heard =
  | Exclude<Said, { status: "called" }>
  | { status: "stopped"; cost: Cost }
  /** It has looked up nothing, and the prompt wants that. */
  | { status: "guessed"; cost: Cost }
  /** It took more for a part of the way than all of it may cost. */
  | { status: "too expensive"; because: TooExpensive; cost: Cost }
  /** A tool of the app threw this. */
  | { status: "failed"; error: unknown; cost: Cost };
