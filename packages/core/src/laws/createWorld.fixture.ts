import { prompts } from "src/laws/prompts.fixture";
import { createMockModel } from "src/mock/createMockModel";
import type { Budget } from "src/types/Budget";
import type { Costs } from "src/types/Costs";
import type { Price } from "src/types/Price";
import type { Store } from "src/types/Store";
import { Muse } from "src/utils/Muse";

/** A `Muse` with two models that the test directs. */
export const createWorld = ({
  budget = null,
  costs = null,
  now,
  price,
  store,
}: {
  budget?: Budget | null;
  costs?: Costs | null;
  now?: () => number;
  price?: Price | null;
  store?: Store;
} = {}) => {
  const how = price === undefined ? {} : { price };
  const writer = createMockModel(how);
  const backup = createMockModel(how);

  const muse = new Muse({
    models: { writer: writer.model, backup: backup.model },
    prompts,
    budget,
    costs,
    ...(now === undefined ? {} : { now }),
    ...(store === undefined ? {} : { store }),
  });

  return { writer, backup, muse };
};
