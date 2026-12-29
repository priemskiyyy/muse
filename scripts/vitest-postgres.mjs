import { onEnd } from "./onEnd.mjs";
import { startPostgres } from "./startPostgres.mjs";

/** The tests of the store get a PostgreSQL: yours in DATABASE_URL, or a new one. */
export const setup = async () => {
  if ((process.env.DATABASE_URL ?? "") !== "") {
    return () => {};
  }

  const { url, stop } = await startPostgres();
  const end = onEnd(stop);

  process.env.DATABASE_URL = url;

  return () => {
    delete process.env.DATABASE_URL;
    end();
  };
};
