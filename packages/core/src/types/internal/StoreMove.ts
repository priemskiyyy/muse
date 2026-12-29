import type { Store } from "src/types/Store";

/** One call of a store, for a random history. */
export type StoreMove =
  | { call: "take"; with: Parameters<Store["take"]>[0] }
  | { call: "keep"; with: Parameters<Store["keep"]>[0] }
  | { call: "drop"; with: Parameters<Store["drop"]>[0] };
