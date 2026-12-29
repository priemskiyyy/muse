import postgresjs from "postgres";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { testDriver } from "src/testing/testDriver.fixture";
import { postgres } from "src/utils/postgres";
import { expect, test } from "vitest";

testDriver({
  name: "postgres.js",
  connect: async () => {
    const sql = postgresjs(await createDatabase("postgresjs"), { max: 20 });

    return {
      open: () => postgres({ sql }),
      run: async (statement) => {
        await sql.unsafe(statement);
      },
      close: () => sql.end(),
    };
  },
});

test("a client that reads a text as something else says so", async () => {
  const { take } = postgres({
    driver: { query: async () => [{ input: 1 }] },
  });

  await expect(
    take({ key: "1", input: "1", lease: "1", lasts: 1 }),
  ).rejects.toThrow('PostgreSQL answered number for "input"');
});

test("whoever was a moment too slow looks again", async () => {
  const row = { input: "1", lease: "berlin", value: null, left: "5000" };
  const answers = [[], [], [row]];

  const { take } = postgres({
    driver: { query: async () => answers.shift() ?? [] },
  });

  expect(
    await take({ key: "1", input: "1", lease: "tokyo", lasts: 1 }),
  ).toMatchObject({ status: "running" });
  expect(answers).toEqual([]);
});
