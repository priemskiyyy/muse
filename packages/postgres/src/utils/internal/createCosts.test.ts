import postgresjs from "postgres";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { postgres } from "src/utils/postgres";
import { expect, onTestFinished, test } from "vitest";

test("the costs of the last days are the ones of today and before, and no older ones", async () => {
  const sql = postgresjs(await createDatabase("costs"), { max: 1 });

  onTestFinished(() => sql.end());

  // A server far away, where it is another day than in UTC: the last one in the morning, and the next one after that.
  const zone =
    new Date().getUTCHours() < 12 ? "Etc/GMT+12" : "Pacific/Kiritimati";

  await sql`select set_config('TimeZone', ${zone}, false)`;

  const { costs } = postgres({ sql });

  for (const age of [0, 1, 2]) {
    await sql`
      insert into muse_costs
      values ((now() at time zone 'utc')::date - ${age}::int, 'fact', 'writer', ${age + 1}, 300, 0)`;
  }

  const read = async (days: number) =>
    (await costs.read({ days })).map(({ attempts }) => attempts);

  expect(await read(1)).toEqual([1]);
  expect(await read(2)).toEqual([2, 1]);
  expect(await read(30)).toEqual([3, 2, 1]);

  await costs.add([
    { prompt: "fact", model: "writer", attempts: 4, micro: 1, unknown: 0 },
  ]);

  expect(await read(1)).toEqual([5]);
});

test("a day that is none is noticed", async () => {
  const { costs } = postgres({
    driver: { query: async () => [{ day: "28.12.2026" }] },
  });

  await expect(costs.read({ days: 1 })).rejects.toThrow(
    'PostgreSQL answered "28.12.2026" for "day", and that is no day.',
  );
});
