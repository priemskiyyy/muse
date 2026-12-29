import type { D1 } from "@priemskiyyy/d1";
import { Muse, prompt } from "@priemskiyyy/muse";
import type { Model } from "@priemskiyyy/muse";
import { serve } from "@priemskiyyy/muse/server";
import { d1 } from "src/d1";
import { z } from "zod";

const COST = { usd: 0.0003, tokens: { in: 100, out: 50 } };

const wait = (long: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, long);
  });

/** Writes a bill for every question, and its answer grows. */
const createWriter = (db: D1): Model => ({
  price: { in: 1, out: 4 },
  ask: async ({ partial, say }) => {
    const title = `Moon ${Math.random()}`;

    await db
      .prepare("insert into bills (about, title) values (?1, ?2)")
      .bind(JSON.stringify(say), title)
      .all();

    for (const long of [4, 6]) {
      partial?.({ title: title.slice(0, long) });
      await wait(20);
    }

    return { status: "said", value: { title }, cost: COST };
  },
});

/** An app on Cloudflare. A Worker has its database only while it answers, so it makes a `Muse` for each request. */
export const createServers = (db: D1) => {
  const muse = new Muse({
    models: { writer: createWriter(db) },
    prompts: {
      fact: prompt({
        input: z.object({ topic: z.string() }),
        output: z.object({ title: z.string() }),
        models: ["writer"],
        maxTokens: 100,
        write: ({ topic }) => topic,
      }),
    },
    store: d1({ db }),
  });

  return {
    fresh: serve({ muse, open: ["fact"] }),
    kept: serve({
      muse,
      open: ["fact"],
      for: (visitor: { id: string }, { input }) =>
        `${visitor.id}:${input.topic}`,
    }),
  };
};
