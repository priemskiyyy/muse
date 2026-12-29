import type { Budget } from "@priemskiyyy/muse";
import type { Name } from "@priemskiyyy/purse";
import type { Own } from "src/types/internal/Own";
import { catchWork } from "src/utils/internal/catchWork";

/** Nobody comes back for the money of a server that died, and the provider may send a bill for it. So it stays held for as long as the longest month, and after that the limit is a new one anyway. */
const FOR_GOOD = "31d";

/** Muse holds the worst price, and a provider may still think of something. Purse takes no more than was held, so the rest is paid on its own, or as much of it as there is. */
const payMore = async (balance: Own, id: Name, lost: number) => {
  const paid = await balance.spend(
    { for: `${id}:more`, cost: lost },
    async () => null,
  );

  if (paid.status === "short" && paid.left > 0) {
    await payMore(balance, id, paid.left);
  }
};

/** Your own money. The provider sends a bill for a wrong answer, too, and maybe also for one that got lost on the way. */
export const createOwn = (balance: Own): Budget => ({
  spend: async ({ id, most }, work) => {
    const paid = await balance.spend({ for: id, most, within: FOR_GOOD }, () =>
      catchWork(most, work),
    );

    if (paid.status !== "done") {
      return { status: "not enough" };
    }

    const { lost, value } = paid;

    if (lost > 0) {
      await payMore(balance, id, lost);
    }

    if (value.status === "thrown") {
      throw value.error;
    }

    return value;
  },
});
