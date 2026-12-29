import type { CostLine } from "src/types/CostLine";
import type { Costs } from "src/types/Costs";
import { toDay } from "src/utils/internal/toDay";

const DAY = 24 * 60 * 60 * 1_000;

/**
 * What every prompt has cost, for a test or for one process. After a restart it is gone. `muse-postgres` and `muse-d1` keep it.
 *
 * @example
 * ```ts
 * const costs = createMemoryCosts();
 * const muse = new Muse({ models, prompts, costs });
 *
 * await muse.ask.fact({ topic: "space" });
 * await costs.read({ days: 1 }); // [{ day: "2026-12-28", prompt: "fact", model: "writer", ... }]
 * ```
 */
export const createMemoryCosts = ({
  now = Date.now,
}: { now?: () => number } = {}): Costs => {
  const rows = new Map<string, CostLine>();

  return {
    add: async (lines) => {
      const day = toDay(now());

      for (const line of lines) {
        const key = JSON.stringify([day, line.prompt, line.model]);
        const { attempts = 0, micro = 0, unknown = 0 } = rows.get(key) ?? {};

        rows.set(key, {
          ...line,
          day,
          attempts: attempts + line.attempts,
          micro: micro + line.micro,
          unknown: unknown + line.unknown,
        });
      }
    },
    read: async ({ days }) => {
      const first = toDay(now() - (days - 1) * DAY);

      return [...rows.values()].filter(({ day }) => day >= first);
    },
  };
};
