import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzleSql } from "drizzle-orm/postgres-js";
import { Pool } from "pg";
import postgresjs from "postgres";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { testDriver } from "src/testing/testDriver.fixture";
import { drizzle } from "src/utils/drizzle";

testDriver({
  name: "Drizzle over pg",
  connect: async () => {
    const connectionString = await createDatabase("drizzle_pg");
    const client = new Pool({ connectionString, max: 20 });
    const db = drizzlePg({ client });

    return {
      open: () => drizzle({ db }),
      run: async (statement) => db.execute(statement),
      close: () => client.end(),
    };
  },
});

testDriver({
  name: "Drizzle over postgres.js",
  connect: async () => {
    const client = postgresjs(await createDatabase("drizzle_sql"), { max: 20 });
    const db = drizzleSql({ client });

    return {
      open: () => drizzle({ db }),
      run: async (statement) => db.execute(statement),
      close: () => client.end(),
    };
  },
});
