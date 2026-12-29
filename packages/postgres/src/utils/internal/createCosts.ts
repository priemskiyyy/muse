import type { CostLine, Costs } from "@priemskiyyy/muse";
import type { Driver } from "src/types/Driver";
import type { Row } from "src/types/Row";
import { readDay } from "src/utils/internal/readDay";
import { readText } from "src/utils/internal/readText";

// In one order for everybody, or two servers that write the same rows would wait for each other for ever.
const ADD = `
insert into muse_costs as own (day, prompt, model, attempts, micro, unknown)
select (now() at time zone 'utc')::date, prompt, model, attempts, micro, unknown
from json_to_recordset($1::text::json)
  as line (prompt text, model text, attempts bigint, micro bigint, unknown bigint)
order by prompt, model
on conflict (day, prompt, model) do update set
  attempts = own.attempts + excluded.attempts,
  micro = own.micro + excluded.micro,
  unknown = own.unknown + excluded.unknown`;

const READ = `
select to_char(day, 'YYYY-MM-DD') as day, prompt, model,
  attempts::text as attempts, micro::text as micro, unknown::text as unknown
from muse_costs
where day > (now() at time zone 'utc')::date - $1::int
order by day, prompt, model`;

const readLine = (row: Row): CostLine => {
  const count = (column: string) => Number.parseInt(readText(row, column), 10);

  return {
    day: readDay(row, "day"),
    prompt: readText(row, "prompt"),
    model: readText(row, "model"),
    attempts: count("attempts"),
    micro: count("micro"),
    unknown: count("unknown"),
  };
};

/** The day is the one of the database, so servers with a wrong clock agree on it. */
export const createCosts = ({ query }: Driver): Costs => ({
  add: async (lines) => {
    await query(ADD, [JSON.stringify(lines)]);
  },
  read: async ({ days }) => {
    const rows = await query(READ, [days]);

    return rows.map(readLine);
  },
});
