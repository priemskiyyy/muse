import type { Answer } from "src/types/Answer";
import type { ObservableValue } from "src/types/ObservableValue";
import type { Writing } from "src/types/Writing";

/**
 * An answer that grows. Its last value is the `answer`. When something of the app throws, only `answer` says so, and `get()` stays `writing`.
 *
 * @example
 * ```ts
 * const run = muse.stream.fact({ topic: "space" });
 *
 * run.subscribe(() => render(run.get()));
 * button.onclick = run.stop;
 *
 * const answer = await run.answer;
 * ```
 */
export type Run<Data, Raw = Data> = ObservableValue<
  Writing<Raw> | Answer<Data, { signal: AbortSignal }>
> & {
  /** Stops the model, so it writes no more than it has. What it wrote until then is paid for. */
  stop: () => void;
  answer: Promise<Answer<Data, { signal: AbortSignal }>>;
};
