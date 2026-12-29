import type { PlainPart } from "src/types/PlainPart";

/**
 * A part of a question. `say`, `image` and `untrusted` make one.
 *
 * @example
 * ```ts
 * const question: Part[] = [say("What is this?"), image(photo.url)];
 * ```
 */
export type Part = PlainPart | { type: "untrusted"; text: string };
