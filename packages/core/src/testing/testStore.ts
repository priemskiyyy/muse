import { createMemoryStore } from "src/mock/createMemoryStore";
import { createStoreHistory } from "src/testing/internal/createStoreHistory";
import { insist } from "src/testing/internal/insist";
import { isAlike } from "src/testing/internal/isAlike";
import { playStore } from "src/testing/internal/playStore";
import { STORE_LAWS } from "src/testing/laws/STORE_LAWS";
import type { StoreSuite } from "src/types/StoreSuite";
import { createId } from "src/utils/internal/createId";

const HISTORIES = 25;

/**
 * Registers every law that a store has to keep, with the `test` of your test runner. A store that passes lets nobody pay twice.
 *
 * At the end it plays random histories, and compares every answer with the store in memory.
 *
 * @example
 * ```ts
 * testStore({ name: "my store", test, open: () => createMyStore({ url }) });
 * ```
 */
export const testStore = ({ name, open, test }: StoreSuite) => {
  for (const [about, law] of Object.entries(STORE_LAWS)) {
    test(`${name}: ${about}`, async () => {
      await law({ berlin: await open(), tokyo: await open(), key: createId() });
    });
  }

  for (let seed = 1; seed <= HISTORIES; seed += 1) {
    test(`${name}: random history ${seed} answers as the one in memory`, async () => {
      const moves = createStoreHistory(seed, createId());
      const memory = createMemoryStore();

      const seen = await playStore(
        { berlin: await open(), tokyo: await open() },
        moves,
      );

      const right = await playStore({ berlin: memory, tokyo: memory }, moves);

      const wrong = moves.findIndex(
        (_, index) => !isAlike(seen[index], right[index]),
      );

      insist(
        wrong === -1,
        `Call ${wrong + 1} answers ${JSON.stringify(right[wrong])}. The history is ${JSON.stringify(moves.slice(0, wrong + 1))}.`,
        seen[wrong],
      );
    });
  }
};
