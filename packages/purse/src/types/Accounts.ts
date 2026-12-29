import type { Customer } from "src/types/internal/Customer";
import type { Own } from "src/types/internal/Own";
import type { UnitPrice } from "src/types/UnitPrice";

/**
 * Who pays.
 *
 * - `own` is your money. It counts whole millionths of a dollar, and it pays for every answer, also for a wrong one, because the provider wants to be paid for those, too.
 * - `customer` pays for good answers only. Without a `price` their balance counts millionths of a dollar as well.
 *
 * With both, an answer needs the money of both.
 *
 * @example
 * ```ts
 * const accounts: Accounts = {
 *   own: books.for({ type: "app", id: "muse" }).micros,
 *   customer: books.for({ type: "user", id: user.id }).credits,
 *   price: 5,
 * };
 * ```
 */
export type Accounts =
  | { own: Own; customer?: never; price?: never }
  | { own?: Own; customer: Customer; price?: UnitPrice };
