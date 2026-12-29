// Kept answers on the D1 of Cloudflare, in its own runtime.
import assert from "node:assert/strict";
import { Muse, prompt } from "@priemskiyyy/muse";
import { d1, schema } from "@priemskiyyy/muse-d1";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { Miniflare } from "miniflare";
import { z } from "zod";

const MAIN = "worker.mjs";

const miniflare = new Miniflare({
  workers: [
    {
      config: {
        name: "consumer",
        compatibilityDate: "2026-12-01",
        manifest: {
          mainModule: MAIN,
          modulesRoot: "/",
          modules: { [MAIN]: { type: "esm", contents: "export default {};" } },
        },
        env: { DB: { type: "d1", id: "DB" } },
      },
    },
  ],
});

const db = await miniflare.getD1Database("DB");

await db.exec(schema);

const writer = createMockModel();

const openMuse = () =>
  new Muse({
    models: { writer: writer.model },
    prompts: {
      fact: prompt({
        input: z.string(),
        output: z.object({ title: z.string() }),
        models: ["writer"],
        maxTokens: 100,
        write: (topic) => topic,
      }),
    },
    store: d1({ db }),
  });

writer.say({ title: "Moon" });

// Two requests, which share nothing but the database.
for (const muse of [openMuse(), openMuse()]) {
  const answer = await muse.ask.fact("space", { for: "ada" });

  assert(answer.status === "done");
  assert.equal(answer.data.title, "Moon");
}

assert.equal(writer.asked.length, 1);

await miniflare.dispose();
