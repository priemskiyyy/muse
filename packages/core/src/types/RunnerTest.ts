/**
 * The `test` of your test runner, so Muse imports none. Those of Vitest, Jest, Bun and Node fit.
 *
 * @example
 * ```ts
 * import { test } from "vitest";
 *
 * testStore({ name: "my store", test, open });
 * ```
 */
export type RunnerTest = (name: string, run: () => Promise<void>) => unknown;
