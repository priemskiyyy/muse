import type { DescribedSchema } from "src/types/DescribedSchema";
import type { NoTools } from "src/types/NoTools";
import type { Prompt } from "src/types/Prompt";
import type { StandardSchema } from "src/types/StandardSchema";
import type { Tools } from "src/types/Tools";

/**
 * Writes one question down: what it takes, what comes back, who is asked, and what it may cost.
 *
 * @example
 * ```ts
 * export const fact = prompt({
 *   input: z.object({ topic: z.string() }),
 *   output: z.object({ title: z.string(), text: z.string().max(280) }),
 *   models: ["writer", "backup"],
 *   most: { usd: 0.02 },
 *   maxTokens: 400,
 *   write: ({ topic }) => `Write one surprising fact about ${topic}`,
 * });
 * ```
 */
export const prompt = <
  Input extends StandardSchema,
  Output extends DescribedSchema,
  const Model extends string,
  Own extends Tools = NoTools,
>(
  one: Prompt<Input, Output, Model, Own>,
) => one;
