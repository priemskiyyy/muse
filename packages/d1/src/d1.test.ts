import { createClient } from "@priemskiyyy/muse/client";
import { testCosts, testStore } from "@priemskiyyy/muse/testing";
import { d1 } from "src/d1";
import type { createServers } from "src/testing/createServers.fixture";
import { openWorkerd } from "src/testing/openWorkerd.fixture";
import type { D1Statement } from "src/types/D1Statement";
import { afterAll, expect, test } from "vitest";

const { close, db, url } = await openWorkerd();

afterAll(close);

type Servers = ReturnType<typeof createServers>;

/** A page of somebody, which sends their name along. */
const openPage = (visitor: string) =>
  createClient<Servers["kept"]>({
    url: `${url}/kept`,
    fetch: (to, { headers, ...init }) => {
      const signed = new Headers(headers);

      signed.set("authorization", visitor);

      return fetch(to, { ...init, headers: signed });
    },
  });

const countBills = async (topic: string) => {
  const { results } = await db
    .prepare("select title from bills where about like ?1")
    .bind(`%"${topic}"%`)
    .all<{ title: string }>();

  return results.length;
};

testStore({ name: "D1", test, open: () => d1({ db }) });
testCosts({
  name: "D1",
  test,
  open: () => d1({ db }).costs,
  write: ({ attempts, day, micro, model, prompt, unknown }) =>
    db
      .prepare("insert into muse_costs values (?1, ?2, ?3, ?4, ?5, ?6)")
      .bind(day, prompt, model, attempts, micro, unknown)
      .all(),
});

test("the costs of the last days are the ones of today and before, and no older ones", async () => {
  const { costs } = d1({ db });

  for (const age of [0, 1, 2]) {
    await db
      .prepare(
        "insert into muse_costs values (date('now', ?1), 'old', 'writer', ?2, 300, 0)",
      )
      .bind(`-${age} days`, age + 1)
      .all();
  }

  const read = async (days: number) => {
    const lines = await costs.read({ days });

    return lines.flatMap(({ attempts, prompt }) => {
      if (prompt !== "old") {
        return [];
      }

      return [attempts];
    });
  };

  expect(await read(1)).toEqual([1]);
  expect(await read(2)).toEqual([2, 1]);
  expect(await read(30)).toEqual([3, 2, 1]);
});

test.each([
  {
    row: { input: 1 },
    says: 'D1 answered number for "input"',
  },
  {
    row: { input: "1", lease: "1", left: "soon" },
    says: 'D1 answered string for "left"',
  },
])("a table of somebody else is noticed: $says", async ({ row, says }) => {
  const statement: D1Statement = {
    bind: () => statement,
    all: async () => ({ results: [row] }),
  };

  const store = d1({ db: { prepare: () => statement } });

  await expect(
    store.take({ key: "1", input: "1", lease: "1", lasts: 1 }),
  ).rejects.toThrow(says);
});

test("a day that is none is noticed", async () => {
  const statement: D1Statement = {
    bind: () => statement,
    all: async () => ({ results: [{ day: "28.12.2026" }] }),
  };

  const { costs } = d1({ db: { prepare: () => statement } });

  await expect(costs.read({ days: 1 })).rejects.toThrow(
    'D1 answered "28.12.2026" for "day", and that is no day.',
  );
});

test("an answer that was kept after somebody looked is not asked again", async () => {
  const store = d1({ db });
  const berlin = { key: "late", input: "moon", lease: "berlin" };

  await store.take({ ...berlin, lasts: 60_000 });
  await store.keep({ ...berlin, value: "It drifts away.", model: "writer" });

  const looks: string[] = [];

  // It looked a moment before, when nothing was there.
  const late = d1({
    db: {
      prepare: (text: string) => {
        looks.push(text);

        return db.prepare(looks.length === 1 ? `${text} and false` : text);
      },
    },
  });

  expect(
    await late.take({ ...berlin, lease: "tokyo", lasts: 60_000 }),
  ).toMatchObject({ status: "kept", value: "It drifts away." });
});

test("twenty pages ask an app on Cloudflare the same, and it is paid once", async () => {
  const { ask } = openPage("ada");

  const askUntilDone = async (): Promise<string> => {
    const answer = await ask.fact({ topic: "together" });

    if (answer.status === "running") {
      return askUntilDone();
    }

    if (answer.status !== "done") {
      return answer.status;
    }

    return answer.data.title;
  };

  const titles = await Promise.all(
    Array.from({ length: 20 }, () => askUntilDone()),
  );

  expect(new Set(titles).size).toBe(1);
  expect(titles[0]).toMatch(/^Moon /);
  expect(await countBills("together")).toBe(1);

  // Somebody else has an answer of their own.
  await openPage("bob").ask.fact({ topic: "together" });
  expect(await countBills("together")).toBe(2);
});

test("an answer grows on its way out of Cloudflare", async () => {
  const { stream } = createClient<Servers["fresh"]>({ url: `${url}/fresh` });
  const run = stream.fact({ topic: "growing" });
  const seen = new Set<string>();

  run.subscribe(() => {
    const now = run.get();

    if (now.status === "writing") {
      seen.add(now.partial?.title ?? "");
    }
  });

  expect(await run.answer).toMatchObject({ status: "done" });
  expect([...seen]).toEqual(expect.arrayContaining(["Moon", "Moon 0"]));
});

test("what is old is thrown away, and not what runs", async () => {
  const { forget, keep, take } = d1({ db });
  const ask = { input: "one", lease: "berlin", lasts: 60_000 };
  const minute = 60_000;

  await take({ ...ask, key: "runs" });
  await take({ ...ask, key: "kept" });
  await keep({ key: "kept", lease: "berlin", value: 1, model: "writer" });

  expect(await forget(new Date(Date.now() - minute))).toBe(0);
  expect(await forget(new Date(Date.now() + minute))).toBeGreaterThan(0);
  expect(await take({ ...ask, key: "kept" })).toEqual({ status: "mine" });
  expect(await take({ ...ask, key: "runs", lease: "tokyo" })).toMatchObject({
    status: "running",
  });
});
