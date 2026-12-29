import { useContext } from "react";
import { MuseContext } from "src/context/MuseContext";
import type { RegisteredClient } from "src/types/RegisteredClient";

/**
 * Gives the client of this tree, for everything that `usePrompt` does not do.
 *
 * @example
 * ```ts
 * const muse = useMuse();
 *
 * const save = async () => {
 *   const answer = await muse.ask.fact({ topic: "space" });
 * };
 * ```
 */
// Written out, because the build would put in the client of an app that registered nothing.
export const useMuse = (): RegisteredClient => {
  const muse = useContext(MuseContext);

  if (muse === null) {
    throw new Error(
      "Muse: this hook found no client. Put <MuseProvider muse={muse}> above it.",
    );
  }

  return muse;
};
