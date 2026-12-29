import type { Costs } from "@priemskiyyy/muse";
import type { connect } from "src/utils/internal/connect";
import { readDay } from "src/utils/internal/readDay";
import { readNumber } from "src/utils/internal/readNumber";
import { readText } from "src/utils/internal/readText";

// SQLite reads `on conflict` after a `select` as a part of a join, unless a `where` stands between them.
const ADD = `
insert into muse_costs (day, prompt, model, attempts, micro, unknown)
select date('now'), value ->> 'prompt', value ->> 'model', value ->> 'attempts', value ->> 'micro', value ->> 'unknown'
from json_each(?1)
where true
on conflict (day, prompt, model) do update set
  attempts = attempts + excluded.attempts,
  micro = micro + excluded.micro,
  unknown = unknown + excluded.unknown`;

const READ = `
select day, prompt, model, attempts, micro, unknown
from muse_costs
where day > date('now', ?1)
order by day, prompt, model`;

type Ask = ReturnType<typeof connect>;

/** The day is the one of D1, so all Workers agree on it. */
export const createCosts = (ask: Ask): Costs => ({
  add: async (lines) => {
    await ask(ADD, [JSON.stringify(lines)]);
  },
  read: async ({ days }) => {
    const rows = await ask(READ, [`-${days} days`]);

    return rows.map((row) => ({
      day: readDay(row, "day"),
      prompt: readText(row, "prompt"),
      model: readText(row, "model"),
      attempts: readNumber(row, "attempts"),
      micro: readNumber(row, "micro"),
      unknown: readNumber(row, "unknown"),
    }));
  },
});
