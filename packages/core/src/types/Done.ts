import type { Bill } from "src/types/Bill";

/**
 * A good answer. It passed the schema and the `checks`.
 *
 * @example
 * ```ts
 * const print = ({ data }: Done<{ title: string }>) => data.title;
 * ```
 */
export type Done<Data> = { status: "done"; data: Data; model: string } & Bill;
