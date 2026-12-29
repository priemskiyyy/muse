import {
  CamelCasePlugin,
  Kysely,
  ParseJSONResultsPlugin,
  PostgresDialect,
  sql,
} from "kysely";
import { Pool } from "pg";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { testDriver } from "src/testing/testDriver.fixture";
import { kysely } from "src/utils/kysely";

testDriver({
  name: "Kysely",
  connect: async () => {
    const connectionString = await createDatabase("kysely");

    const db = new Kysely<object>({
      dialect: new PostgresDialect({
        pool: new Pool({ connectionString, max: 20 }),
      }),
      // An app may have them, and they are not for the questions of Muse.
      plugins: [new ParseJSONResultsPlugin(), new CamelCasePlugin()],
    });

    return {
      open: () => kysely({ db }),
      run: (statement) => sql.raw(statement).execute(db),
      close: () => db.destroy(),
    };
  },
});
