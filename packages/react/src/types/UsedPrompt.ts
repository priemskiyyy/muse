import type { PromptInput } from "src/types/PromptInput";
import type { PromptName } from "src/types/PromptName";
import type { PromptState } from "src/types/PromptState";

/**
 * What `usePrompt` gives. The three functions stay the same for as long as the screen is there.
 *
 * @example
 * ```tsx
 * const StopButton = ({ stop }: Pick<UsedPrompt<"fact">, "stop">) => <button onClick={stop}>Stop</button>;
 * ```
 */
export type UsedPrompt<Name extends PromptName> = {
  state: PromptState<Name>;
  /** Stops the last question, if there is one, and asks this. */
  ask: (input: PromptInput<Name>) => void;
  /** Stops the model on the server. */
  stop: () => void;
  /** Stops, and forgets the answer. */
  reset: () => void;
};
