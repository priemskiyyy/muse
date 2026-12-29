import { SQL } from "bun";
import { afterAll, beforeAll, test } from "bun:test";
import { testCosts, testStore } from "@priemskiyyy/muse/testing";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { insertCosts } from "src/testing/insertCosts.fixture";
import { postgres } from "src/utils/postgres";

// The client of Bun only exists there, so its laws run there. `pnpm test:bun` gives them a PostgreSQL.

const clients: SQL[] = [];

beforeAll(async () => {
  clients.push(new SQL(await createDatabase("bun"), { max: 20 }));
});

afterAll(async () => {
  await Promise.all(clients.map((sql) => sql.close()));
});

const getClient = () => {
  const [sql] = clients;

  if (sql === undefined) {
    throw new Error("The client is not open.");
  }

  return sql;
};

const open = () => postgres({ sql: getClient() });

testStore({ name: "Bun", test, open });
testCosts({
  name: "Bun",
  test,
  open: () => open().costs,
  write: async (line) => {
    await getClient().unsafe(insertCosts(line));
  },
});
