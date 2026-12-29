/**
 * What a prompt has that looks nothing up.
 *
 * @example
 * ```ts
 * const fact: Prompt<typeof Topic, typeof Fact, "writer", NoTools> = prompt({ ... });
 * ```
 */
export type NoTools = Record<never, never>;
