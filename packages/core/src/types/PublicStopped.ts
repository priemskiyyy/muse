/**
 * Whoever asked has left.
 *
 * @example
 * ```ts
 * const isOver = (answer: PublicAnswer<string> | PublicStopped) => answer.status === "stopped";
 * ```
 */
export type PublicStopped = { status: "stopped" };
