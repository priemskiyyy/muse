/**
 * Another server asks the same question right now. By `until` it is over, or somebody else may begin, or it asks the next model and takes a little longer.
 *
 * @example
 * ```ts
 * const retry = ({ until }: Running) => jobs.add("fact", { runAt: until });
 * ```
 */
export type Running = { status: "running"; until: Date };
