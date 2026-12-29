import type { Embedder } from "src/types/Embedder";
import type { CallTools } from "src/types/internal/CallTools";
import type { MockEmbedder } from "src/types/MockEmbedder";
import type { MockModel } from "src/types/MockModel";
import type { MockOptions } from "src/types/MockOptions";
import type { MockAnswer } from "src/types/MockAnswer";
import type { Models } from "src/types/Models";
import type { PromptModels } from "src/types/PromptModels";
import type { Prompts } from "src/types/Prompts";
import type { SchemaInput } from "src/types/SchemaInput";
import type { Muse } from "src/utils/Muse";

/**
 * What `createTestMuse` gives: a `Muse` of the same type as yours, and the strings behind it.
 *
 * @example
 * ```ts
 * const { muse, say, models }: TestMuse<typeof models, typeof prompts> = createTestMuse(app.muse);
 * ```
 */
export type TestMuse<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
> = {
  muse: Muse<All, Asked>;
  /** Lets the first model of a prompt say something, or what a function makes of the question. The type knows what fits. */
  say: {
    [Name in keyof Asked]: (
      value: MockAnswer<SchemaInput<Asked[Name]["output"]>>,
      options?: Omit<MockOptions, "prompt">,
    ) => void;
  };
  /** Lets the first model of a prompt call a tool. Your real tool runs, so say what it finds there first. */
  call: { [Name in keyof Asked]: CallTools<Asked[Name]> };
  models: {
    [Name in keyof All]: All[Name] extends Embedder ? MockEmbedder : MockModel;
  };
};
