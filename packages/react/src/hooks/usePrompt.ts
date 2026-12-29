import { useMemo, useSyncExternalStore } from "react";
import { useMuse } from "src/hooks/useMuse";
import type { AnyClient } from "src/types/internal/AnyClient";
import type { PromptName } from "src/types/PromptName";
import type { UsedPrompt } from "src/types/UsedPrompt";
import { createSession } from "src/utils/createSession";

/**
 * Asks a prompt from a screen, and renders again while its answer grows.
 *
 * A new question stops the old one, and so does leaving the page: nobody pays for an answer that nobody sees.
 *
 * @example
 * ```tsx
 * const { state, ask, stop } = usePrompt("fact");
 *
 * if (state.status === "writing") {
 *   return <p onClick={stop}>{state.partial?.text}</p>;
 * }
 *
 * return <button onClick={() => ask({ topic: "space" })}>Tell me more</button>;
 * ```
 */
export function usePrompt<Name extends PromptName>(
  prompt: Name,
): UsedPrompt<Name>;

export function usePrompt(prompt: string): object {
  const muse: AnyClient = useMuse();
  const start = muse.stream[prompt];

  if (start === undefined) {
    throw new Error(`Muse: this client has no prompt "${prompt}".`);
  }

  const session = useMemo(() => createSession(start), [start]);

  const { ask, get, reset, stop, subscribe } = session;
  // Nobody has asked yet on a server, nor while a page wakes up, so it is idle there, too.
  const state = useSyncExternalStore(subscribe, get, get);

  return { state, ask, stop, reset };
}
