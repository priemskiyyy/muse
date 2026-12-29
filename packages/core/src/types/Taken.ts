/**
 * What a store says to whoever wants to ask.
 *
 * - `mine`: nobody else asks, and nobody else may until the lease is over.
 * - `kept`: there is an answer already. `lease` names whose it is, so that only this one can be dropped.
 * - `running`: somebody else asks right now.
 * - `another input`: this key is about another question.
 *
 * @example
 * ```ts
 * const taken: Taken = { status: "running", until: new Date("2026-12-28T12:00:00Z") };
 * ```
 */
export type Taken =
  | { status: "mine" }
  | { status: "kept"; value: unknown; model: string; lease: string }
  | { status: "running"; until: Date }
  | { status: "another input" };
