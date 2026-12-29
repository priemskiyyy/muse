import type { OfKind } from "src/types/internal/OfKind";
import type { Model } from "src/types/Model";

/**
 * The models that a prompt may ask: all but the embedders.
 *
 * @example
 * ```ts
 * type Name = keyof PromptModels<{ writer: Model; small: Embedder }>; // "writer"
 * ```
 */
export type PromptModels<All> = OfKind<All, Model>;
