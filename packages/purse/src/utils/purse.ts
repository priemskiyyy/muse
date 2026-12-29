import { joinBudgets } from "@priemskiyyy/muse";
import type { Budget } from "@priemskiyyy/muse";
import type { Accounts } from "src/types/Accounts";
import { createCustomer } from "src/utils/internal/createCustomer";
import { createOwn } from "src/utils/internal/createOwn";

/**
 * A budget whose money is in Purse, so it is still counted after a restart, and shared by all of your servers.
 *
 * Purse says at once when too little is there, also while other questions hold money that they will give back. So let some room above the worst price of what you ask at the same time.
 *
 * @example
 * ```ts
 * const app = books.for({ type: "app", id: "muse" });
 * const ada = books.for({ type: "user", id: "ada" });
 *
 * const { ask } = muse.budget(
 *   purse({ own: app.micros, customer: ada.credits, price: 5 }),
 * );
 * ```
 */
export const purse = ({ customer, own, price }: Accounts): Budget => {
  if (customer === undefined) {
    return createOwn(own);
  }

  const paying = createCustomer(customer, price);

  if (own === undefined) {
    return paying;
  }

  // Whoever cannot pay is told first, and leaves no line in your own books.
  return joinBudgets(paying, createOwn(own));
};
