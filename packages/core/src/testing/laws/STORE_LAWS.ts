import { sleep } from "src/mock/internal/sleep";
import { insist } from "src/testing/internal/insist";
import { isAlike } from "src/testing/internal/isAlike";
import { VALUES } from "src/testing/internal/VALUES";
import type { Store } from "src/types/Store";

const LONG = 600_000;

type Law = (stores: {
  berlin: Store;
  tokyo: Store;
  key: string;
}) => Promise<void>;

const ask = (key: string, lease: string, lasts = LONG) => ({
  key,
  lease,
  lasts,
  input: "one",
});

/** What has to be true for every store, with two servers that share it. */
export const STORE_LAWS: { [name: string]: Law } = {
  "of twenty who take at once, one gets it": async ({ berlin, key, tokyo }) => {
    const all = await Promise.all(
      Array.from({ length: 20 }, (_, index) =>
        (index % 2 === 0 ? berlin : tokyo).take(ask(key, `lease ${index}`)),
      ),
    );

    const mine = all.filter(({ status }) => status === "mine").length;
    const running = all.filter(({ status }) => status === "running").length;

    insist(mine === 1, "Exactly one of twenty gets it.", mine);
    insist(running === 19, "All the others hear that it is running.", running);
  },

  "of twenty who come after a dead server, one gets it": async ({
    berlin,
    key,
    tokyo,
  }) => {
    await berlin.take(ask(key, "dead", 1));
    await sleep(20);

    const all = await Promise.all(
      Array.from({ length: 20 }, (_, index) =>
        (index % 2 === 0 ? berlin : tokyo).take(ask(key, `lease ${index}`)),
      ),
    );

    const mine = all.filter(({ status }) => status === "mine").length;

    insist(mine === 1, "Exactly one of twenty takes it over.", mine);
  },

  "who has to wait hears until when": async ({ berlin, key, tokyo }) => {
    const start = Date.now();

    await berlin.take(ask(key, "berlin", 60_000));

    const taken = await tokyo.take(ask(key, "tokyo"));

    // The clock of a database may be a little off.
    insist(
      taken.status === "running" &&
        Math.abs(taken.until.getTime() - start - 60_000) < 30_000,
      "`until` is a `Date`, a minute from now.",
      taken,
    );
  },

  "what was kept comes back as it was, to everybody": async ({
    berlin,
    key,
    tokyo,
  }) => {
    for (const [index, value] of VALUES.entries()) {
      const own = `${key}:${index}`;

      await berlin.take(ask(own, "berlin"));
      await berlin.keep({ key: own, lease: "berlin", value, model: "writer" });

      const taken = await tokyo.take(ask(own, "tokyo"));

      insist(
        isAlike(taken, {
          status: "kept",
          value,
          model: "writer",
          lease: "berlin",
        }),
        `Value ${index} comes back with its model and its lease.`,
        taken.status,
      );
    }
  },

  "a kept answer stays when the lease is over": async ({
    berlin,
    key,
    tokyo,
  }) => {
    await berlin.take(ask(key, "berlin", 1_000));
    await berlin.keep({ key, lease: "berlin", value: 1, model: "writer" });
    await sleep(1_100);

    const { status } = await tokyo.take(ask(key, "tokyo"));

    insist(status === "kept", "A kept answer has no end.", status);
  },

  "one key is for one input, while it runs and when it is kept": async ({
    berlin,
    key,
    tokyo,
  }) => {
    const other = { ...ask(key, "tokyo"), input: "other" };

    await berlin.take(ask(key, "berlin"));

    const running = await tokyo.take(other);

    await berlin.keep({ key, lease: "berlin", value: 1, model: "writer" });

    const kept = await tokyo.take(other);

    insist(
      running.status === "another input" && kept.status === "another input",
      "Another input is told so both times.",
      [running.status, kept.status],
    );
  },

  "a lease that is over goes to the next one, and the old one can do nothing more":
    async ({ berlin, key, tokyo }) => {
      await berlin.take(ask(key, "berlin", 1));
      await sleep(20);

      const taken = await tokyo.take({ ...ask(key, "tokyo"), input: "other" });

      insist(
        taken.status === "mine",
        "It is free again, also for another input.",
        taken,
      );

      await berlin.keep({
        key,
        lease: "berlin",
        value: "old",
        model: "writer",
      });
      await berlin.drop({ key, lease: "berlin" });

      const { status } = await berlin.take({
        ...ask(key, "berlin"),
        input: "other",
      });

      insist(
        status === "running",
        "The old one keeps and drops nothing.",
        status,
      );

      await tokyo.keep({ key, lease: "tokyo", value: "new", model: "writer" });

      const kept = await berlin.take({ ...ask(key, "lima"), input: "other" });

      insist(
        kept.status === "kept" && kept.value === "new",
        "The new one keeps its own.",
        kept,
      );
    },

  "taking it again with the same lease gives more time": async ({
    berlin,
    key,
    tokyo,
  }) => {
    await berlin.take(ask(key, "berlin", 1_000));

    const again = await berlin.take(ask(key, "berlin", LONG));

    await sleep(1_100);

    const { status } = await tokyo.take(ask(key, "tokyo"));

    insist(again.status === "mine", "It is still the same one's.", again);
    insist(status === "running", "It has the new time.", status);
  },

  "a lease that was over and that nobody took can still keep": async ({
    berlin,
    key,
    tokyo,
  }) => {
    await berlin.take(ask(key, "berlin", 1));
    await sleep(20);
    await berlin.keep({ key, lease: "berlin", value: 1, model: "writer" });

    const { status } = await tokyo.take(ask(key, "tokyo"));

    insist(status === "kept", "What was paid for is kept.", status);
  },

  "whoever drops it lets the next one in, and a stranger cannot": async ({
    berlin,
    key,
    tokyo,
  }) => {
    await berlin.take(ask(key, "berlin"));
    await tokyo.drop({ key, lease: "tokyo" });

    const stranger = await tokyo.take(ask(key, "tokyo"));

    await berlin.drop({ key, lease: "berlin" });

    const next = await tokyo.take(ask(key, "tokyo"));

    insist(
      stranger.status === "running",
      "A stranger drops nothing.",
      stranger,
    );
    insist(next.status === "mine", "After a drop it is free.", next);
  },

  "a kept answer can be dropped by its lease, once": async ({
    berlin,
    key,
    tokyo,
  }) => {
    await berlin.take(ask(key, "berlin"));
    await berlin.keep({ key, lease: "berlin", value: 1, model: "writer" });
    await tokyo.drop({ key, lease: "berlin" });

    const taken = await tokyo.take(ask(key, "tokyo"));

    await tokyo.keep({ key, lease: "tokyo", value: 2, model: "writer" });
    await berlin.drop({ key, lease: "berlin" });

    const { status } = await berlin.take(ask(key, "lima"));

    insist(taken.status === "mine", "It is free again.", taken);
    insist(status === "kept", "The answer after it stays.", status);
  },

  "nobody is touched by what happens to another key": async ({
    berlin,
    key,
    tokyo,
  }) => {
    await berlin.take(ask(key, "berlin"));
    await tokyo.take(ask(`${key}%`, "berlin"));
    await tokyo.keep({
      key: `${key}%`,
      lease: "berlin",
      value: 1,
      model: "writer",
    });
    await tokyo.drop({ key: `${key}_`, lease: "berlin" });

    const { status } = await berlin.take(ask(key, "tokyo"));

    insist(status === "running", "The first one still runs.", status);
  },

  "keys that only look alike are not the same": async ({
    berlin,
    key,
    tokyo,
  }) => {
    const own = `${key}:Moon \u00e9`;

    await berlin.take(ask(own, "berlin"));
    await berlin.keep({ key: own, lease: "berlin", value: 1, model: "writer" });

    for (const other of [
      "moon \u00e9",
      "Moon e",
      "Moon e\u0301",
      "Moon \u00e9 ",
    ]) {
      const { status } = await tokyo.take(ask(`${key}:${other}`, "tokyo"));

      insist(
        status === "mine",
        `"${other}" does not get the answer of "Moon \u00e9".`,
        status,
      );
    }
  },
};
