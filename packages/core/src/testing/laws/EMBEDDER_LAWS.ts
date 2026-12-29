import { insist } from "src/testing/internal/insist";
import { isAlike } from "src/testing/internal/isAlike";
import { waitUntil } from "src/testing/internal/waitUntil";
import type { EmbedderScene } from "src/types/EmbedderScene";
import type { EmbedderSuite } from "src/types/EmbedderSuite";

const PRICE = { in: 20 };
const TOKENS = 100;
const USD = 0.002;

type Law = (create: EmbedderSuite["create"]) => Promise<void>;

/** Another vector for every text. */
const toVector = (text: string) => [text.length, text.charCodeAt(0), 0.5];

const play = (create: EmbedderSuite["create"], does: EmbedderScene["does"]) =>
  create({ does, toVector, tokens: TOKENS }, { price: PRICE });

const createSignal = () => new AbortController().signal;

const isNear = (one: number, other: number) => Math.abs(one - other) < 1e-6;

/** What it has to say when its provider gives nothing. */
const TROUBLES: EmbedderScene["does"][] = ["too busy", "offline", "broken"];

export const EMBEDDER_LAWS: { [name: string]: Law } = {
  "each text has its vector, in the same order, for one request with its cost":
    async (create) => {
      const { asked, model } = play(create, "said");
      const texts = ["moon", "a bee dances", "x"];
      const said = await model.embed({ texts, signal: createSignal() });

      insist(
        said.status === "said" && isAlike(said.vectors, texts.map(toVector)),
        "The vectors are the ones of the provider, in the order of the texts.",
        said,
      );
      insist(asked().length === 1, "It asks once.", asked().length);
      insist(
        said.cost.usd !== null &&
          isNear(said.cost.usd, USD) &&
          said.cost.tokens?.in === TOKENS,
        "What the provider reported is in `cost`.",
        said.cost,
      );
    },

  ...Object.fromEntries(
    TROUBLES.map((does): [string, Law] => [
      `when the provider is "${does}", it says so, once`,
      async (create) => {
        const { asked, model } = play(create, does);

        const said = await model.embed({
          texts: ["moon"],
          signal: createSignal(),
        });

        insist(
          said.status === "unavailable" && said.because === does,
          `It is unavailable, because "${does}".`,
          said,
        );
        insist(
          asked().length === 1,
          "It asks once, because Muse does not see another attempt.",
          asked().length,
        );
        insist(
          said.cost.usd === null ||
            (said.cost.usd === 0 && does === "too busy"),
          "What nobody reported is `null`. Only one that is busy takes nothing, and that is 0.",
          said.cost,
        );
      },
    ]),
  ),

  "it gives the price that it got": async (create) => {
    const { price } = play(create, "said").model;

    insist(isAlike(price, PRICE), "`price` is the one of its options.", price);
  },

  "a stop reaches the provider": async (create) => {
    const { asked, isStopped, model } = play(create, "silent");
    const stop = new AbortController();

    // What it says or throws then is of no interest to anybody.
    const ignore = () => null;

    model.embed({ texts: ["moon"], signal: stop.signal }).then(ignore, ignore);

    await waitUntil(() => asked().length > 0);
    insist(asked().length > 0, "The provider is asked.");
    insist(!isStopped(), "Nobody has stopped it yet.");
    stop.abort();
    await waitUntil(isStopped);
    insist(isStopped(), "The provider hears of it.");
  },
};
