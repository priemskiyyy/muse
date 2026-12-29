import { createMemoryStore } from "src/mock/createMemoryStore";
import { findBrokenLaws } from "src/testing/findBrokenLaws.fixture";
import { testStore } from "src/testing/testStore";
import type { Store } from "src/types/Store";
import { expect, test } from "vitest";

const shared = createMemoryStore();

testStore({ name: "memory", test, open: () => shared });

const createForgetful = (change: (store: Store) => Partial<Store>) => {
  const store = createMemoryStore();

  return { ...store, ...change(store) };
};

/** Mistakes that somebody makes who writes a store. */
const MISTAKES: [string, (store: Store) => Partial<Store>, RegExp][] = [
  [
    "everybody gets it",
    () => ({ take: async () => ({ status: "mine" }) }),
    /of twenty who take at once/,
  ],
  [
    "a stranger may drop",
    (store) => {
      const leases = new Map<string, string>();

      return {
        take: (ask) => {
          leases.set(ask.key, ask.lease);

          return store.take(ask);
        },
        drop: async ({ key, lease }) => {
          await store.drop({ key, lease });
          await store.drop({ key, lease: "berlin" });
        },
      };
    },
    /a stranger cannot/,
  ],
  [
    "a kept answer has an end",
    (store) => ({
      take: async (ask) => {
        const taken = await store.take(ask);

        if (taken.status === "kept") {
          return { status: "mine" };
        }

        return taken;
      },
    }),
    /a kept answer stays/,
  ],
  [
    "the model is forgotten",
    (store) => ({ keep: (ask) => store.keep({ ...ask, model: "" }) }),
    /comes back as it was/,
  ],
  [
    "a sign gets lost on the way",
    (store) => ({
      keep: (ask) =>
        store.keep({
          ...ask,
          value: JSON.parse(
            JSON.stringify(ask.value).replaceAll(String.raw`\u0000`, ""),
          ),
        }),
    }),
    /comes back as it was/,
  ],
  [
    "another input is not told",
    (store) => ({ take: (ask) => store.take({ ...ask, input: "" }) }),
    /one key is for one input/,
  ],
  [
    "a lease never ends",
    (store) => ({ take: (ask) => store.take({ ...ask, lasts: 600_000 }) }),
    /a lease that is over goes to the next one/,
  ],
  [
    "a time in seconds",
    (store) => ({
      take: (ask) => store.take({ ...ask, lasts: ask.lasts / 1_000 }),
    }),
    /hears until when/,
  ],
  [
    "keys are read as patterns",
    (store) => {
      const cut = (key: string) => key.replace(/[%_].*$/, "");

      return {
        take: (ask) => store.take({ ...ask, key: cut(ask.key) }),
        drop: (ask) => store.drop({ ...ask, key: cut(ask.key) }),
      };
    },
    /what happens to another key/,
  ],
  [
    "a dead server is followed in two steps",
    (store) => {
      const ends = new Map<string, number>();

      return {
        take: async (ask) => {
          const end = ends.get(ask.key) ?? Infinity;

          // Between here and the next line, somebody else looks, too.
          await Promise.resolve();

          if (end <= Date.now()) {
            return { status: "mine" };
          }

          const taken = await store.take(ask);

          if (taken.status === "mine") {
            ends.set(ask.key, Date.now() + ask.lasts);
          }

          return taken;
        },
      };
    },
    /after a dead server/,
  ],
  [
    "a small letter is a large one",
    (store) => {
      const fold = (key: string) => key.toLowerCase();

      return {
        take: (ask) => store.take({ ...ask, key: fold(ask.key) }),
        keep: (ask) => store.keep({ ...ask, key: fold(ask.key) }),
      };
    },
    /only look alike/,
  ],
  [
    "a space at the end is nothing",
    (store) => ({
      take: (ask) => store.take({ ...ask, key: ask.key.trimEnd() }),
      keep: (ask) => store.keep({ ...ask, key: ask.key.trimEnd() }),
    }),
    /only look alike/,
  ],
  [
    "a letter with an accent is the one without",
    (store) => {
      const fold = (key: string) =>
        key.normalize("NFD").replaceAll(/\p{M}/gu, "");

      return {
        take: (ask) => store.take({ ...ask, key: fold(ask.key) }),
        keep: (ask) => store.keep({ ...ask, key: fold(ask.key) }),
      };
    },
    /only look alike/,
  ],
];

test.concurrent.each(MISTAKES)(
  "it finds a store where %s",
  async (_, change, law) => {
    const store = createForgetful(change);

    const broken = await findBrokenLaws((test) =>
      testStore({ name: "bad", test, open: () => store }),
    );

    expect(broken).toContainEqual(expect.stringMatching(law));
  },
);
