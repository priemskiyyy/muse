import type { Store } from "src/types/Store";
import type { StoreRow } from "src/types/StoreRow";
import { toTaken } from "src/utils/toTaken";

type Row = Omit<StoreRow, "left"> & { until: number };

/**
 * A store that forgets everything when the process ends. For tests, and to read before you write one that remembers.
 *
 * @example
 * ```ts
 * const store = createMemoryStore();
 * const [berlin, tokyo] = [createServer({ store }), createServer({ store })];
 * ```
 */
export const createMemoryStore = ({
  now = Date.now,
}: { now?: () => number } = {}): Store => {
  const rows = new Map<string, Row>();

  /** The row, unless it belongs to somebody else by now. */
  const find = ({ key, lease }: { key: string; lease: string }) => {
    const row = rows.get(key);

    if (row?.lease !== lease) {
      return null;
    }

    return row;
  };

  return {
    take: async ({ input, key, lasts, lease }) => {
      const row = rows.get(key);

      const taken =
        row === undefined
          ? null
          : toTaken(
              { ...row, left: row.until - now() },
              { input, lease },
              now(),
            );

      if (taken !== null) {
        return taken;
      }

      rows.set(key, { input, lease, until: now() + lasts, kept: null });

      return { status: "mine" };
    },
    keep: async ({ model, value, ...ask }) => {
      const row = find(ask);

      if (row !== null) {
        row.kept = { json: JSON.stringify(value), model };
      }
    },
    drop: async (ask) => {
      if (find(ask) !== null) {
        rows.delete(ask.key);
      }
    },
  };
};
