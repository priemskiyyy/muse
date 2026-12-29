import type { JsonSchema } from "src/types/JsonSchema";
import type { PlainPart } from "src/types/PlainPart";
import type { Toolbox } from "src/types/Toolbox";

/**
 * What an adapter asks a model.
 *
 * `partial` is only there when somebody watches. It takes what is written so far, as a value and not as text.
 *
 * @example
 * ```ts
 * const ask = async ({ say, json, maxTokens, signal }: Question): Promise<Said> => { ... };
 * ```
 */
export type Question = {
  /** Its name in `prompts`, for whoever counts at the provider. */
  prompt: string;
  say: PlainPart[];
  /** What the answer has to look like. It is always an object, and it has every field: `null` says that one is missing, and Muse takes it out again. */
  json: JsonSchema;
  maxTokens: number;
  signal: AbortSignal;
  /** Only there when the prompt has tools. */
  tools?: Toolbox;
  partial?: (value: unknown) => void;
};
