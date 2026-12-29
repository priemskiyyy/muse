import { toTaken } from "@priemskiyyy/muse";
import type { LastingStore } from "@priemskiyyy/muse";
import type { D1 } from "src/types/D1";
import { connect } from "src/utils/internal/connect";
import { createCosts } from "src/utils/internal/createCosts";
import { readRow } from "src/utils/internal/readRow";

/** Milliseconds by the clock of D1, because every Worker has another one. */
const NOW = "cast(unixepoch('subsec') * 1000 as integer)";

const LOOK = `
select input, lease, model, value, until - ${NOW} as left
from muse_answers
where key = ?1`;

/** Of many who do this at once, one gets a row back: D1 does one statement after the other. */
const TAKE = `
insert into muse_answers (key, input, lease, until)
values (?1, ?2, ?3, ${NOW} + ?4)
on conflict (key) do update set
  input = excluded.input,
  lease = excluded.lease,
  until = excluded.until
where muse_answers.value is null and (
  muse_answers.until <= ${NOW}
  or (muse_answers.lease = excluded.lease and muse_answers.input = excluded.input)
)
returning key`;

const KEEP = `
update muse_answers
set value = ?3, model = ?4, until = ${NOW}
where key = ?1 and lease = ?2`;

const DROP = "delete from muse_answers where key = ?1 and lease = ?2";

const FORGET = `
delete from muse_answers
where until < ?1 and until <= ${NOW}
returning 1 as gone`;

/**
 * Keeps answers in the table `muse_answers` of your D1. Every call is one statement, and D1 does each of those whole or not at all.
 *
 * @example
 * ```ts
 * const store = d1({ db: env.DB });
 * ```
 */
export const d1 = ({ db }: { db: D1 }): LastingStore => {
  const ask = connect(db);

  return {
    costs: createCosts(ask),
    take: async (wanted) => {
      const { input, key, lasts, lease } = wanted;

      for (;;) {
        const [row] = await ask(LOOK, [key]);
        const taken = row === undefined ? null : toTaken(readRow(row), wanted);

        if (taken !== null) {
          return taken;
        }

        const [mine] = await ask(TAKE, [key, input, lease, lasts]);

        if (mine !== undefined) {
          return { status: "mine" };
        }

        // Somebody was quicker, so the row says something else now.
      }
    },
    keep: async ({ key, lease, model, value }) => {
      await ask(KEEP, [key, lease, JSON.stringify(value), model]);
    },
    drop: async ({ key, lease }) => {
      await ask(DROP, [key, lease]);
    },
    forget: async (before) => {
      const gone = await ask(FORGET, [before.getTime()]);

      return gone.length;
    },
  };
};
