import type { Budget } from "@priemskiyyy/muse";
import type { Customer } from "src/types/internal/Customer";
import type { UnitPrice } from "src/types/UnitPrice";
import { MICRO } from "src/utils/internal/MICRO";

const createPrice = (price: UnitPrice | undefined) => {
  if (price === undefined) {
    return (micro: number) => micro;
  }

  if (typeof price === "number") {
    return () => price;
  }

  return (micro: number) => price(micro / MICRO);
};

/** The money of somebody else. They pay for what they can use, and for the rest their units come back. */
export const createCustomer = (
  balance: Customer,
  price?: UnitPrice,
): Budget => {
  const toUnits = createPrice(price);

  return {
    spend: async ({ id, most }, work) => {
      const held = await balance.hold({ for: id, most: toUnits(most) });

      if (held.status !== "held") {
        return { status: "not enough" };
      }

      try {
        const { isGood, used, value } = await work();

        if (isGood) {
          await balance.charge({ for: id, used: toUnits(used) });
        } else {
          await balance.release({ for: id });
        }

        return { status: "done", value };
      } catch (error) {
        await balance.release({ for: id });

        throw error;
      }
    },
  };
};
