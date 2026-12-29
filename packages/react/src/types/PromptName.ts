import type { RegisteredStream } from "src/types/internal/RegisteredStream";
import type { Unregistered } from "src/types/internal/Unregistered";
import type { RegisteredClient } from "src/types/RegisteredClient";

/**
 * The prompts that the server has opened.
 *
 * @example
 * ```ts
 * const name: PromptName = "fact";
 * ```
 */
export type PromptName = RegisteredClient extends Unregistered
  ? Unregistered
  : Extract<keyof RegisteredStream, string>;
