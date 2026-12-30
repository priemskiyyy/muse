import type { Duration } from "@priemskiyyy/noon";
import type { Check } from "src/types/Check";
import type { DescribedSchema } from "src/types/DescribedSchema";
import type { Fallible } from "src/types/Fallible";
import type { NoTools } from "src/types/NoTools";
import type { Part } from "src/types/Part";
import type { SchemaOutput } from "src/types/SchemaOutput";
import type { StandardSchema } from "src/types/StandardSchema";
import type { Tools } from "src/types/Tools";

/**
 * One question to a model, written down once. `prompt()` makes one.
 *
 * @example
 * ```ts
 * const fact: Prompt<typeof Topic, typeof Fact, "writer" | "backup"> = prompt({ ... });
 * ```
 */
export type Prompt<
  Input extends StandardSchema,
  Output extends DescribedSchema,
  Model extends string,
  Own extends Tools = NoTools,
> = {
  input: Input;
  output: Output;
  /** The first one is asked first. The others are for when it could not. */
  models: [Model, ...Model[]];
  /** How long an answer may be. Without it nobody can say what one may cost. */
  maxTokens: number;
  /** For all attempts of one question together, in dollars. */
  most?: { usd: number };
  /** For one attempt. The default is `"60s"`. */
  timeout?: Duration;
  /** How often a model sees its own mistakes and answers again. That costs money, so the default is 0. */
  repair?: number;
  /** After which answers the next model is asked. The default is `invalid`, `refused` and `unavailable`. */
  next?: Fallible[];
  /** What the model may look up before it answers. */
  tools?: Own;
  /** How many times one attempt may call a tool. The worst price has all of them. The default is 3. */
  calls?: number;
  /** Whether an answer counts only when a tool has run before. Some models answer at once, with something that they made up. The default is `false`. */
  mustLookUp?: boolean;
  /** What a schema cannot say. */
  checks?: Check<NoInfer<SchemaOutput<Input>>, NoInfer<SchemaOutput<Output>>>[];
  write: (input: NoInfer<SchemaOutput<Input>>) => string | Part[];
};
