/**
 * A mistake of whoever wrote the program. Whatever a person can act on is an answer with a `status`, and never an error.
 *
 * - `bad input`: the input does not pass the schema of the prompt.
 * - `bad prompt`: a prompt that cannot be asked, such as one with a model that is not there.
 * - `bad model`: a price that is no price.
 * - `bad budget`: an amount that is no amount.
 * - `another input`: one `for` was asked with two inputs.
 *
 * @example
 * ```ts
 * const code: MuseErrorCode = "bad input";
 * ```
 */
export type MuseErrorCode =
  "bad input" | "bad prompt" | "bad model" | "bad budget" | "another input";
