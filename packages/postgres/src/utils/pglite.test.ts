import { PGlite } from "@electric-sql/pglite";
import { testDriver } from "src/testing/testDriver.fixture";
import { pglite } from "src/utils/pglite";
import { schema } from "src/utils/schema";

testDriver({
  name: "PGlite",
  connect: async () => {
    const db = new PGlite();

    await db.exec(schema);

    return {
      open: () => pglite({ db }),
      run: (statement) => db.query(statement),
      close: () => db.close(),
    };
  },
});
