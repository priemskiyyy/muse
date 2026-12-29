import type { RegisteredStream } from "src/types/internal/RegisteredStream";
import type { PromptName } from "src/types/PromptName";

/**
 * What a prompt needs.
 *
 * @example
 * ```ts
 * const input: PromptInput<"fact"> = { topic: "space" };
 * ```
 */
export type PromptInput<Name extends PromptName> = RegisteredStream extends {
  [One in Name]: (input: infer Input, ...rest: never[]) => unknown;
}
  ? Input
  : never;
