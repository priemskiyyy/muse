import type { RegisteredStream } from "src/types/internal/RegisteredStream";
import type { PromptName } from "src/types/PromptName";

/**
 * What a screen shows for a prompt: nobody has asked yet, an answer that grows, or how it ended.
 *
 * @example
 * ```tsx
 * const Fact = ({ state }: { state: PromptState<"fact"> }) =>
 *   match(state)
 *     .with({ status: "idle" }, () => null)
 *     .with({ status: "writing" }, ({ partial }) => <p>{partial?.text}</p>)
 *     .with({ status: "done" }, ({ data }) => <p>{data.text}</p>)
 *     .with({ status: "unavailable" }, ({ again }) => <p>Try again in {again.in}</p>)
 *     .otherwise(({ status }) => <p>{status}</p>);
 * ```
 */
export type PromptState<Name extends PromptName> =
  | { status: "idle" }
  | (RegisteredStream extends {
      [One in Name]: (...rest: never[]) => { get: () => infer State };
    }
      ? State
      : never);
