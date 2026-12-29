import { Purse, memory } from "@priemskiyyy/purse";

/** Books in memory for one test. `app` is you, and `ada` is somebody who pays you. */
export const createBooks = async ({
  credits = 0,
  micros = 0,
  now = Date.now,
}: { credits?: number; micros?: number; now?: () => number } = {}) => {
  const books = new Purse({
    owners: ["app", "user"],
    units: { micros: {}, credits: {} },
    store: memory({ now }),
  });

  const app = books.for({ type: "app", id: "muse" });
  const ada = books.for({ type: "user", id: "ada" });

  await app.micros.give(micros, { for: "budget:1", until: null });
  await ada.credits.give(credits, { for: "order:1", until: null });

  return { ada, app };
};
