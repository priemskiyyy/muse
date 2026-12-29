import postgresjs from "postgres";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { createStore } from "src/utils/internal/createStore";
import { toRows } from "src/utils/internal/toRows";
import { expect, test } from "vitest";

test("an answer that was kept after somebody looked is not asked again", async () => {
  const sql = postgresjs(await createDatabase("late"));

  const store = createStore({
    query: async (text, values) => toRows(await sql.unsafe(text, values)),
  });

  const berlin = { key: "1", input: "moon", lease: "berlin" };

  await store.take({ ...berlin, lasts: 60_000 });
  await store.keep({ ...berlin, value: "It drifts away.", model: "writer" });

  const looks: string[] = [];

  // It looked a moment before, when nothing was there.
  const late = createStore({
    query: async (text, values) => {
      looks.push(text);

      if (looks.length === 1) {
        return [];
      }

      return toRows(await sql.unsafe(text, values));
    },
  });

  expect(
    await late.take({ ...berlin, lease: "tokyo", lasts: 60_000 }),
  ).toMatchObject({ status: "kept", value: "It drifts away." });

  await sql.end();
});
