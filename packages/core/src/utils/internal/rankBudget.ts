import type { Budget } from "src/types/Budget";

const createRanks = () => {
  const ranks = new WeakMap<Budget, number>();

  let next = 0;

  return (budget: Budget) => {
    const rank = ranks.get(budget) ?? next;

    if (rank === next) {
      ranks.set(budget, rank);
      next += 1;
    }

    return rank;
  };
};

/** A place in the one order in which everybody asks for money. With two orders, two questions could each hold what the other one waits for, and then both wait for ever. */
export const rankBudget = createRanks();
