import type { PlainPart } from "src/types/PlainPart";

/**
 * A picture, by its address. The price of the model needs `image` for it.
 *
 * @example
 * ```ts
 * write: ({ photo }) => [say("What is this?"), image(photo)];
 * ```
 */
export const image = (url: string): PlainPart => ({ type: "image", url });
