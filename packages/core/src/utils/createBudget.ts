import type { MemoryBudget } from "src/types/MemoryBudget";
import { isOver } from "src/utils/internal/isOver";
import { MICRO } from "src/utils/internal/MICRO";
import { MuseError } from "src/utils/MuseError";
import { onAbort } from "src/utils/internal/onAbort";
import { toLimit } from "src/utils/internal/toLimit";

/**
 * A budget in memory, for one run or one request. `muse.budget({ usd })` makes one of these. Make it yourself to share it between two `Muse`. Money that has to survive a restart belongs into Purse.
 *
 * @example
 * ```ts
 * const budget = createBudget({ usd: 0.5 });
 * const [texts, titles] = [writer.budget(budget), editor.budget(budget)];
 * ```
 */
export const createBudget = ({ usd }: { usd: number }): MemoryBudget => {
  const most = toLimit(usd);

  if (most === null) {
    throw new MuseError("bad budget", `${usd} dollars are no budget.`);
  }

  const line = new Set<() => void>();

  let spent = 0;
  let held = 0;

  const waitForOthers = (signal: AbortSignal | undefined) =>
    new Promise<void>((resolve) => {
      const go = () => {
        line.delete(go);
        forget();
        resolve();
      };

      line.add(go);

      const forget = onAbort(signal, go);
    });

  const hold = async (amount: number, signal: AbortSignal | undefined) => {
    while (spent + held + amount > most) {
      // The others hold their worst price and give most of it back. So wait for them before saying no.
      const isHopeless = spent + amount > most;

      if (isHopeless || isOver(signal)) {
        return false;
      }

      await waitForOthers(signal);
    }

    held += amount;

    return true;
  };

  return {
    spent: () => spent / MICRO,
    left: () => Math.max(0, most - spent - held) / MICRO,
    spend: async (ask, work) => {
      if (!(await hold(ask.most, ask.signal))) {
        return { status: "not enough" };
      }

      // Whoever throws may have been billed.
      let used = ask.most;

      try {
        const done = await work();

        used = done.used;

        return { status: "done", value: done.value };
      } finally {
        held -= ask.most;
        spent += used;

        for (const go of [...line]) {
          go();
        }
      }
    },
  };
};
