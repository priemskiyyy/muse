import { readFile } from "node:fs/promises";
import { Miniflare } from "miniflare";
import { schema } from "src/schema";

const MAIN = "worker.mjs";

/** The runtime of Cloudflare on this machine, with an empty D1 in it and the app of `worker.fixture.ts`. */
export const openWorkerd = async () => {
  const { WORKER: file } = process.env;

  if (file === undefined) {
    throw new Error("WORKER is not set. `scripts/vitest-workerd.mjs` sets it.");
  }

  const contents = await readFile(file, "utf8");

  const miniflare = new Miniflare({
    workers: [
      {
        config: {
          name: "muse",
          compatibilityDate: "2026-12-01",
          manifest: {
            mainModule: MAIN,
            modulesRoot: "/",
            modules: { [MAIN]: { type: "esm", contents } },
          },
          env: { DB: { type: "d1", id: "DB" } },
        },
      },
    ],
  });

  const url = await miniflare.ready;
  const db = await miniflare.getD1Database("DB");

  await db.exec(schema);
  // A migration may run twice.
  await db.exec(schema);
  await db.exec("create table bills (about text not null, title text)");

  return { db, url: url.origin, close: () => miniflare.dispose() };
};
