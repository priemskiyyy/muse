import { toTaken } from "@priemskiyyy/muse";
import type { Driver } from "src/types/Driver";
import type { LastingStore } from "@priemskiyyy/muse";
import { createCosts } from "src/utils/internal/createCosts";
import { readRow } from "src/utils/internal/readRow";
import { readText } from "src/utils/internal/readText";

const LOOK = `
select input, lease, model, value::text as value,
  (extract(epoch from until - now()) * 1000)::bigint::text as left
from muse_answers
where key = $1`;

/** Of many who do this at once, one gets a row back. PostgreSQL lets the others wait for that one, and looks at the `where` again then. */
const TAKE = `
insert into muse_answers as own (key, input, lease, until)
values ($1, $2, $3, now() + $4::float8 * interval '1 millisecond')
on conflict (key) do update set
  input = excluded.input,
  lease = excluded.lease,
  until = excluded.until
where own.value is null and (
  own.until <= now()
  or (own.lease = excluded.lease and own.input = excluded.input)
)
returning key`;

// The text goes through `text`, or a driver would write it as JSON once more.
const KEEP = `
update muse_answers
set value = $3::text::json, model = $4, until = now()
where key = $1 and lease = $2`;

const DROP = "delete from muse_answers where key = $1 and lease = $2";

const FORGET = `
with gone as (
  delete from muse_answers
  where until < to_timestamp($1::float8 / 1000) and until <= now()
  returning key
)
select count(*)::text as gone from gone`;

/** Every call is one statement, and PostgreSQL does each of those whole or not at all. */
export const createStore = ({ query }: Driver): LastingStore => ({
  costs: createCosts({ query }),
  take: async (ask) => {
    const { input, key, lasts, lease } = ask;

    for (;;) {
      const [row] = await query(LOOK, [key]);
      const taken = row === undefined ? null : toTaken(readRow(row), ask);

      if (taken !== null) {
        return taken;
      }

      const [mine] = await query(TAKE, [key, input, lease, lasts]);

      if (mine !== undefined) {
        return { status: "mine" };
      }

      // Somebody was quicker, so the row says something else now.
    }
  },
  keep: async ({ key, lease, model, value }) => {
    await query(KEEP, [key, lease, JSON.stringify(value), model]);
  },
  drop: async ({ key, lease }) => {
    await query(DROP, [key, lease]);
  },
  forget: async (before) => {
    const [row = {}] = await query(FORGET, [before.getTime()]);

    return Number.parseInt(readText(row, "gone"), 10);
  },
});
