import type { Check } from "src/types/Check";

/** Any check. A method may take less than it says, so the ones of all prompts fit in here. What each of them gets has passed the schema that it was written for. */
export type AnyCheck = {
  check(
    one: Parameters<Check<unknown, unknown>>[0],
  ): ReturnType<Check<unknown, unknown>>;
}["check"];
