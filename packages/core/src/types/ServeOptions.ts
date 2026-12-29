import type { Budget } from "src/types/Budget";
import type { Models } from "src/types/Models";
import type { PromptModels } from "src/types/PromptModels";
import type { Prompts } from "src/types/Prompts";
import type { ServedQuestion } from "src/types/ServedQuestion";
import type { Muse } from "src/utils/Muse";

/**
 * What `serve` needs: your `Muse`, and which prompts strangers may ask.
 *
 * @example
 * ```ts
 * const server = serve({
 *   muse,
 *   open: ["fact"],
 *   budget: (user: User) => purse({ customer: books.for(user).credits, price: 5 }),
 * });
 * ```
 */
export type ServeOptions<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
  Open extends keyof Asked & string,
  Context,
> = {
  muse: Muse<All, Asked>;
  /** Only these exist outside. */
  open: [Open, ...Open[]];
  /** Who pays for this question, or how much it may cost. Without it only the `most` of the prompt counts. */
  budget?: (
    context: Context,
    question: ServedQuestion<Pick<Asked, Open>>,
  ) => Budget | { usd: number } | Promise<Budget | { usd: number }>;
  /** What an answer is for, so that it is kept and paid once. Whoever sends the same gets the same, so put the user in when the answer is only for them. A kept answer does not grow. */
  for?: (
    context: Context,
    question: ServedQuestion<Pick<Asked, Open>>,
  ) => string;
};
