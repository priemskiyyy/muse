import { createMockModel } from "@priemskiyyy/muse/mock";
import { testCosts, testStore } from "@priemskiyyy/muse/testing";
import { Muse, prompt } from "@priemskiyyy/muse";
import type { LastingStore } from "@priemskiyyy/muse";
import { insertCosts } from "src/testing/insertCosts.fixture";
import { afterAll, beforeAll, expect, test } from "vitest";
import { z } from "zod";

type TestClient = {
  /** Opens the store as another server does. */
  open: () => LastingStore;
  run: (statement: string) => Promise<unknown>;
  close: () => Promise<unknown>;
};

/** Every law of a store over this client, and a whole question. */
export const testDriver = ({
  connect,
  name,
}: {
  name: string;
  connect: () => Promise<TestClient>;
}) => {
  const opened: TestClient[] = [];

  const getClient = () => {
    const [client] = opened;

    if (client === undefined) {
      throw new Error("The client is not open.");
    }

    return client;
  };

  const open = () => getClient().open();

  beforeAll(async () => {
    opened.push(await connect());
  });

  afterAll(async () => {
    await Promise.all(opened.map((client) => client.close()));
  });

  testStore({ name, test, open });
  testCosts({
    name,
    test,
    open: () => open().costs,
    write: (line) => getClient().run(insertCosts(line)),
  });

  test(`${name}: an answer is paid once, and thrown away when it is old`, async () => {
    const writer = createMockModel();

    const createServer = () =>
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
        store: open(),
      });

    writer.say({ title: "Moon" });

    for (const { ask } of [createServer(), createServer()]) {
      expect(await ask.fact("space", { for: "1" })).toMatchObject({
        status: "done",
        data: { title: "Moon" },
      });
    }

    expect(writer.asked).toHaveLength(1);

    const { forget, take } = open();
    const running = { key: "running", input: "", lease: "1", lasts: 60_000 };

    await take(running);

    expect(await forget(new Date(Date.now() - 60_000))).toBe(0);
    expect(await forget(new Date(Date.now() + 60_000))).toBeGreaterThan(0);

    // Nobody pays twice because somebody has tidied up.
    expect(await take({ ...running, lease: "2" })).toMatchObject({
      status: "running",
    });

    writer.say({ title: "Mars" });

    expect(await createServer().ask.fact("space", { for: "1" })).toMatchObject({
      data: { title: "Mars" },
    });
  });
};
