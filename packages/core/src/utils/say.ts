import type { PlainPart } from "src/types/PlainPart";

/**
 * Text of your own.
 *
 * @example
 * ```ts
 * write: ({ photo }) => [say("What is this?"), image(photo)];
 * ```
 */
export const say = (text: string): PlainPart => ({ type: "text", text });
