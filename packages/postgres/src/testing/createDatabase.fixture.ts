import { Client } from "pg";
import { schema } from "src/utils/schema";

const readServer = () => {
  const { DATABASE_URL: url } = process.env;

  if (url === undefined) {
    throw new Error(
      "The tests need a PostgreSQL. `pnpm test:unit` starts one, or set DATABASE_URL to yours. They make databases of their own there, named muse_test_..., and touch no other.",
    );
  }

  return url;
};

const ask = async (url: string, questions: string[]) => {
  const client = new Client({ connectionString: url });

  await client.connect();

  try {
    for (const question of questions) {
      await client.query(question);
    }
  } finally {
    await client.end();
  }
};

/** Makes an empty database with the table of Muse, and says where it is. */
export const createDatabase = async (name: string) => {
  const server = readServer();
  const database = `muse_test_${name}`;
  const url = new URL(server);

  url.pathname = `/${database}`;

  await ask(server, [
    `drop database if exists ${database} with (force)`,
    `create database ${database}`,
  ]);
  // A migration may run twice.
  await ask(url.href, [schema, schema]);

  return url.href;
};
