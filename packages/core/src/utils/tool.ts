import type { DescribedSchema } from "src/types/DescribedSchema";
import type { Tool } from "src/types/Tool";

/**
 * Writes down something that a model may look up before it answers.
 *
 * It is for looking something up, and not for doing something: a second model may call it again, and nobody knows before whether one does at all.
 *
 * @example
 * ```ts
 * const weather = tool({
 *   about: "The weather in a city right now",
 *   input: z.object({ city: z.string() }),
 *   run: ({ city }, { signal }) => loadWeather(city, { signal }),
 * });
 *
 * const outfit = prompt({
 *   // ...
 *   tools: { weather },
 *   calls: 2,
 * });
 * ```
 */
export const tool = <Input extends DescribedSchema>(one: Tool<Input>) => one;
