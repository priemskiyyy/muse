import type { Failure } from "src/types/Failure";
import type { MockOptions } from "src/types/MockOptions";

/** What a model for tests does when somebody asks it. */
export type Act = Omit<MockOptions, "pause"> &
  (
    | ({ say: unknown } & Pick<MockOptions, "pause">)
    | { fail: Failure }
    | { call: string; input: unknown }
  );
