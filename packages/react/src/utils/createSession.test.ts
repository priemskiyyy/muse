import { createMockClient } from "@priemskiyyy/muse/mock";
import type { server } from "src/hooks/server.fixture";
import { createSession } from "src/utils/createSession";
import { expect, test } from "vitest";

const rest = () => Promise.resolve();

/** A place on the screen that somebody has looked at and left. */
const leave = async () => {
  const { asked, muse } = createMockClient<typeof server>();

  const session = createSession((input) =>
    muse.stream.fact({ topic: `${input}` }),
  );

  session.subscribe(() => {})();
  await rest();

  return {
    ...session,
    topics: () => asked.map(({ input: { topic } }) => topic),
  };
};

test("a question on a page that is gone is asked nobody", async () => {
  const { ask, topics } = await leave();

  ask("space");
  await rest();

  expect(topics()).toEqual([]);
});

test("a question that is a little earlier than whoever looks is asked, and only the last one", async () => {
  const { ask, subscribe, topics } = await leave();

  ask("space");
  ask("the sea");
  subscribe(() => {});
  await rest();

  expect(topics()).toEqual(["the sea"]);
});

test("a question that somebody took back before it was asked is asked nobody", async () => {
  const { ask, get, reset, subscribe, topics } = await leave();

  ask("space");
  subscribe(() => {});
  reset();
  await rest();

  expect(topics()).toEqual([]);
  expect(get()).toEqual({ status: "idle" });
});

test("a new question does not say that the old one was stopped", () => {
  const { muse } = createMockClient<typeof server>();
  const seen: string[] = [];

  const { ask, get, subscribe } = createSession(() =>
    muse.stream.fact({ topic: "space" }),
  );

  subscribe(() => {
    seen.push(get().status);
  });

  ask({ topic: "space" });
  ask({ topic: "the sea" });

  expect(seen).toEqual(["writing", "writing"]);
});
