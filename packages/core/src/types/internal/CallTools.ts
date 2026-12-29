import type { AnyPrompt } from "src/types/AnyPrompt";
import type { AnyTool } from "src/types/AnyTool";
import type { MockOptions } from "src/types/MockOptions";
import type { NoTools } from "src/types/NoTools";
import type { SchemaInput } from "src/types/SchemaInput";

type CallEach<Own> = {
  [Name in keyof Own]: Own[Name] extends AnyTool
    ? (
        input: SchemaInput<Own[Name]["input"]>,
        options?: Omit<MockOptions, "pause" | "prompt">,
      ) => void
    : never;
};

/** One function for every tool of a prompt. One that was written right into a `Muse` and has none says that it may have any, and then there is no function. */
export type CallTools<One extends AnyPrompt> = One extends {
  tools?: infer Own;
}
  ? CallEach<string extends keyof Own ? NoTools : Own>
  : never;
