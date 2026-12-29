import type { Embedder } from "src/types/Embedder";
import type { Model } from "src/types/Model";

/**
 * Models by the part they play, such as `writer` and `backup`, and embedders beside them.
 *
 * @example
 * ```ts
 * const models: Models = { writer, backup, small };
 * ```
 */
export type Models = { [name: string]: Model | Embedder };
