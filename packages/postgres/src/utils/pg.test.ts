import { Pool, types } from "pg";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { testDriver } from "src/testing/testDriver.fixture";
import { pg } from "src/utils/pg";

const TEXT: number = types.builtins.TEXT;

/** Some clients cannot read every type, so Muse asks only for texts. This one refuses all others. */
const strict = {
  getTypeParser: (type: number) => {
    if (type === TEXT) {
      return (text: string) => text;
    }

    return () => {
      throw new Error(`Nobody promised to read the type ${type}.`);
    };
  },
};

testDriver({
  name: "pg",
  connect: async () => {
    const connectionString = await createDatabase("pg");
    const pool = new Pool({ connectionString, max: 20, types: strict });

    return {
      open: () => pg({ pool }),
      run: async (statement) => {
        await pool.query(statement);
      },
      close: () => pool.end(),
    };
  },
});
