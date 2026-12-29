import { createRandom } from "src/testing/internal/createRandom";
import type { StoreMove } from "src/types/internal/StoreMove";

const LONG = 600_000;

/** Calls of three servers for one key, in an order that nobody thought of. A lease of one millisecond is over before the next call. */
export const createStoreHistory = (seed: number, key: string): StoreMove[] => {
  const { next, pick } = createRandom(seed);

  return Array.from({ length: 12 }, (_, index): StoreMove => {
    const lease = pick(["berlin", "tokyo", "lima"]);
    const call = pick(["take", "take", "keep", "drop"]);

    if (call === "keep") {
      return { call, with: { key, lease, value: { index }, model: lease } };
    }

    if (call === "drop") {
      return { call, with: { key, lease } };
    }

    return {
      call: "take",
      with: {
        key,
        lease,
        input: next() < 0.8 ? "one" : "other",
        lasts: next() < 0.3 ? 1 : LONG,
      },
    };
  });
};
