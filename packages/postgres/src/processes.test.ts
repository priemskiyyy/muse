import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";
import postgresjs from "postgres";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { startServer } from "src/testing/startServer.fixture";
import { postgres } from "src/utils/postgres";
import { afterAll, expect, test } from "vitest";
import { z } from "zod";

// Law 5: one `for` is paid once for a kept answer. Here with servers that share nothing but the database.

const SERVERS = ["berlin", "tokyo", "lima", "oslo"];
const QUESTIONS = 40;

const Titles = z.array(z.object({ topic: z.string(), title: z.string() }));

const open = async (name: string) => {
  const url = await createDatabase(name);
  const sql = postgresjs(url, { max: 5 });

  await sql`
    create table bills (
      id serial primary key,
      about text not null,
      title text not null,
      is_good boolean,
      began_at timestamptz not null default clock_timestamp(),
      over_at timestamptz
    )`;
  await sql`create table arrivals (server text primary key)`;

  return { sql, url };
};

const databases: Awaited<ReturnType<typeof open>>[] = [];

const openNext = async (name: string) => {
  const database = await open(name);

  databases.push(database);

  return database;
};

afterAll(async () => {
  await Promise.all(databases.map(({ sql }) => sql.end()));
});

test("four servers ask the same forty questions at once, and each good answer is paid once", async () => {
  const { sql, url } = await openNext("processes");

  const servers = SERVERS.map((SERVER) =>
    startServer({
      DATABASE_URL: url,
      SERVER,
      SERVERS: `${SERVERS.length}`,
      QUESTIONS: `${QUESTIONS}`,
    }),
  );

  for (const { read } of servers) {
    await expect.poll(read, { timeout: 20_000 }).toEqual(["ready"]);
  }

  for (const { go } of servers) {
    go();
  }

  const codes = await Promise.all(servers.map(({ ended }) => ended));

  expect(codes).toEqual([0, 0, 0, 0]);

  const answers = servers.flatMap(({ read }) =>
    Titles.parse(JSON.parse(read()[1] ?? "")),
  );

  const good = await sql<{ title: string }[]>`
    select title from bills where is_good`;

  // Everybody has the answer that was paid, twice on each server.
  expect(answers).toHaveLength(QUESTIONS * SERVERS.length * 2);
  expect(good).toHaveLength(QUESTIONS);
  expect(new Set(answers.map(({ title }) => title))).toEqual(
    new Set(good.map(({ title }) => title)),
  );

  const together = await sql`
    select 1 from bills one
    join bills other on one.about = other.about and one.id < other.id
    where other.began_at < one.over_at`;

  expect(together).toHaveLength(0);

  const { costs } = postgres({ sql });
  const lines = await costs.read({ days: 2 });

  const [{ bills } = { bills: 0 }] = await sql<{ bills: number }[]>`
    select count(*)::int as bills from bills`;

  // All of them write into one row, and it has every bill.
  expect(lines.reduce((sum, { attempts }) => sum + attempts, 0)).toBe(bills);
  expect(bills).toBeGreaterThan(QUESTIONS);

  const servedBy = new Set(good.map(({ title }) => title.split(" ")[0]));

  // Otherwise this has tested one server.
  expect(servedBy.size).toBeGreaterThan(1);
});

test("a server that dies has its question for as long as it said, and then the next one gets it", async () => {
  const { sql, url } = await openNext("dying");

  const server = startServer({ DATABASE_URL: url, TROUBLE: "dies" });

  await expect.poll(server.read, { timeout: 20_000 }).toEqual(["ready"]);
  server.go();
  await expect.poll(server.read, { timeout: 20_000 }).toContain("asked");
  server.kill();
  await server.ended;

  const writer = createMockModel();

  const { ask } = new Muse({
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
    store: postgres({ sql }),
  });

  const early = await ask.fact("topic 0", { for: "topic 0" });

  expect(early).toMatchObject({ status: "running" });
  expect(writer.asked).toHaveLength(0);

  await sql`update muse_answers set until = now()`;
  writer.say({ title: "Moon" });

  expect(await ask.fact("topic 0", { for: "topic 0" })).toMatchObject({
    status: "done",
    data: { title: "Moon" },
  });
});
