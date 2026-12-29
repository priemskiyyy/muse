import type { ObservableValue } from "src/types/ObservableValue";
import type { PublicAnswer } from "src/types/PublicAnswer";
import type { PublicStopped } from "src/types/PublicStopped";
import type { PublicWriting } from "src/types/PublicWriting";

/**
 * An answer that grows in a browser. Its last value is the `answer`, and that never rejects.
 *
 * @example
 * ```ts
 * const run = muse.stream.fact({ topic: "space" });
 *
 * run.subscribe(() => render(run.get()));
 * button.onclick = run.stop;
 * ```
 */
export type ClientRun<
  Data,
  Raw = Data,
  Keeps extends boolean = false,
> = ObservableValue<
  PublicWriting<Raw> | PublicAnswer<Data, Keeps> | PublicStopped
> & {
  /** Stops the model on the server. */
  stop: () => void;
  answer: Promise<PublicAnswer<Data, Keeps> | PublicStopped>;
};
