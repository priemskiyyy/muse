import type { DescribedSchema } from "src/types/DescribedSchema";
import type { SchemaOutput } from "src/types/SchemaOutput";

/**
 * Something that a model may look up before it answers. `tool()` makes one.
 *
 * @example
 * ```ts
 * const weather: Tool<typeof City> = tool({ about: "The weather in a city", input: City, run: loadWeather });
 * ```
 */
export type Tool<Input extends DescribedSchema> = {
  /** Tells the model what comes back, and when to ask for it. */
  about: string;
  input: Input;
  /**
   * Gives a text, or a value that becomes JSON. The `signal` stops it when nobody waits any more.
   *
   * What the model may know about a failure is something to give back. What is thrown comes out of `ask`.
   */
  run: (
    input: NoInfer<SchemaOutput<Input>>,
    options: { signal: AbortSignal },
  ) => unknown;
  /** How long a result may be. A longer one never gets to the model. The default is 2000 bytes, because the model reads each of them, and they are in the worst price. */
  most?: { bytes: number };
};
