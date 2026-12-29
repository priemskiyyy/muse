import { once } from "node:events";
import { Muse, prompt, toUnavailable } from "@priemskiyyy/muse";
import type { Model } from "@priemskiyyy/muse";
import postgresjs from "postgres";
import { postgres } from "src/utils/postgres";
import { z } from "zod";

// A server of its own, in a process of its own. `processes.test.ts` starts several of them over one database, and each asks the same questions at the same time.

const {
  DATABASE_URL = "",
  QUESTIONS = "1",
  SERVER = "",
  SERVERS = "1",
  TROUBLE,
} = process.env;

const COST = { usd: 0.0003, tokens: { in: 100, out: 50 } };

const sql = postgresjs(DATABASE_URL, { max: 10 });

/** A line for the test that has started this process. */
const tell = (line: string) => {
  process.stdout.write(`${line}\n`);
};

const wait = (long: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, long);
  });

/** On a machine that is busy, the first server would have every answer before the others are awake. */
const waitForAll = async (): Promise<void> => {
  const arrived = await sql`select 1 from arrivals`;

  if (arrived.length < Number.parseInt(SERVERS, 10)) {
    await wait(5);

    return waitForAll();
  }
};

/** It writes a bill for everything that it is asked, and one of three times it does not want to answer. */
const writer: Model = {
  price: { in: 1, out: 4 },
  ask: async ({ say }) => {
    const about = JSON.stringify(say);
    const title = `${SERVER} ${Math.random()}`;

    const [bill] = await sql<{ id: number }[]>`
      insert into bills (about, title) values (${about}, ${title})
      returning id`;

    if (TROUBLE === "dies") {
      tell("asked");
      await wait(60_000);
    }

    await waitForAll();
    await wait(Math.random() * 20);

    const isGood = Math.random() > 0.3;

    await sql`
      update bills set over_at = clock_timestamp(), is_good = ${isGood}
      where id = ${bill?.id ?? 0}`;

    if (isGood) {
      return { status: "said", value: { title }, cost: COST };
    }

    return toUnavailable({ status: 500 });
  },
};

const store = postgres({ sql });

const muse = new Muse({
  models: { writer },
  prompts: {
    fact: prompt({
      input: z.string(),
      output: z.object({ title: z.string() }),
      models: ["writer"],
      maxTokens: 100,
      write: (topic) => topic,
    }),
  },
  store,
  costs: store.costs,
});

/** As a page does it: whoever hears that it runs or that it failed comes again. */
const askUntilDone = async (topic: string): Promise<string> => {
  const answer = await muse.ask.fact(topic, { for: topic });

  if (answer.status === "done") {
    return answer.data.title;
  }

  await wait(Math.random() * 10);

  return askUntilDone(topic);
};

// They start one after the other, and have to ask at the same time.
tell("ready");
await once(process.stdin, "data");
process.stdin.destroy();
await sql`insert into arrivals (server) values (${SERVER})`;

const topics = Array.from(
  { length: Number.parseInt(QUESTIONS, 10) },
  (_, index) => `topic ${index}`,
);

const titles = await Promise.all(
  [...topics, ...topics].map(async (topic) => ({
    topic,
    title: await askUntilDone(topic),
  })),
);

await sql.end();
tell(JSON.stringify(titles));
