import { createTestQuestion } from "src/testing/internal/createTestQuestion";
import { insist } from "src/testing/internal/insist";
import { isAlike } from "src/testing/internal/isAlike";
import { readSaid } from "src/testing/internal/readSaid";
import { waitUntil } from "src/testing/internal/waitUntil";
import type { ModelScene } from "src/types/ModelScene";
import type { ModelSuite } from "src/types/ModelSuite";
import type { Said } from "src/types/Said";
import type { Toolbox } from "src/types/Toolbox";

const PRICE = { in: 1, out: 4, image: 0.01 };
const VALUE = { title: "Moon", text: "It drifts away." };
const CALL = { name: "weather", input: { city: "Berlin" } };
const TOKENS = { in: 100, out: 50 };
const USD = 0.0003;

const TOOL = {
  about: "The weather in a city",
  json: { type: "object", properties: { city: { type: "string" } } },
};

/** What has to be somewhere in a request, whatever a provider calls it. */
const SIGNS = {
  "The text": "What is this?",
  "A picture with an address": "https://example.com/moon.png",
  "A picture that is in the question": "iVBORw0KGgo",
  "`maxTokens`": "321",
  "The schema of `json`": "distance",
};

type Does = ModelScene["does"];
type Law = (create: ModelSuite["create"]) => Promise<void>;

/** What an adapter has to say when its provider does this. Another scene does not compile before it is in here. */
const EXPECTED: {
  [Is in Exclude<Does, "called" | "silent">]: { does: Is; right: string };
} = {
  said: { does: "said", right: "said" },
  garbled: { does: "garbled", right: "garbled" },
  refused: { does: "refused", right: "refused" },
  "cut off": { does: "cut off", right: "cut off" },
  "too busy": { does: "too busy", right: "unavailable: too busy" },
  offline: { does: "offline", right: "unavailable: offline" },
  broken: { does: "broken", right: "unavailable: broken" },
};

/** Fail in another place when somebody watches, because then the provider has begun to write. */
const WATCHED = [
  EXPECTED.garbled,
  EXPECTED.refused,
  EXPECTED["cut off"],
  EXPECTED["too busy"],
  EXPECTED.offline,
];

const play = (create: ModelSuite["create"], does: Does) =>
  create({ does, value: VALUE, call: CALL, tokens: TOKENS }, { price: PRICE });

const verifyCost = (said: Said) => {
  const { tokens, usd } = said.cost;

  if (said.status === "unavailable") {
    insist(
      usd === null || (usd === 0 && said.because === "too busy"),
      "What nobody reported is `null`. Only one that is busy takes nothing, and that is 0.",
      said.cost,
    );

    return;
  }

  insist(
    usd !== null &&
      Math.abs(usd - USD) < 1e-9 &&
      tokens?.in === TOKENS.in &&
      tokens.out === TOKENS.out,
    "Whatever the provider reported was paid for, so it is in `cost`.",
    said.cost,
  );
};

const scenes = Object.values(EXPECTED).map(({ does, right }): [string, Law] => [
  `when the provider does "${does}", it says "${right}", once and with the cost`,
  async (create) => {
    const { asked, model } = play(create, does);
    const said = await model.ask(createTestQuestion());

    insist(readSaid(said) === right, `It says "${right}".`, readSaid(said));
    insist(
      asked().length === 1,
      "It asks once, because Muse does not see another attempt.",
      asked().length,
    );
    verifyCost(said);
  },
]);

export const MODEL_LAWS: { [name: string]: Law } = {
  ...Object.fromEntries(scenes),

  "what the model said comes back as it is": async (create) => {
    const { model } = play(create, "said");
    const said = await model.ask(createTestQuestion());

    insist(
      said.status === "said" && isAlike(said.value, VALUE),
      "The value is the one of the provider, and nobody has changed it.",
      said,
    );
  },

  "it gives the price that it got": async (create) => {
    const { price } = play(create, "said").model;

    insist(isAlike(price, PRICE), "`price` is the one of its options.", price);
  },

  "whoever watches sees it grow, and gets the same answer for one request":
    async (create) => {
      const { asked, model } = play(create, "said");
      const seen: unknown[] = [];

      const said = await model.ask(
        createTestQuestion({ partial: (value) => seen.push(value) }),
      );

      insist(seen.length > 0, "`partial` is called while the model writes.");
      insist(
        isAlike(seen.at(-1), VALUE),
        "The last part is all of it.",
        seen.at(-1),
      );
      insist(
        said.status === "said" && isAlike(said.value, VALUE),
        "The answer is the same as without `partial`.",
        said,
      );
      insist(asked().length === 1, "It is still one request.", asked().length);
      verifyCost(said);
    },

  "whoever watches one that fails hears the same": async (create) => {
    for (const { does, right } of WATCHED) {
      const { asked, model } = play(create, does);

      const said = await model.ask(createTestQuestion({ partial: () => {} }));

      insist(readSaid(said) === right, `It says "${right}".`, readSaid(said));
      insist(asked().length === 1, "It asks once.", asked().length);
      verifyCost(said);
    }
  },

  "the provider gets all of the question": async (create) => {
    for (const more of [{}, { partial: () => {} }]) {
      const { asked, model } = play(create, "said");

      const { status } = await model.ask(
        createTestQuestion({
          ...more,
          maxTokens: 321,
          json: {
            type: "object",
            properties: { distance: { type: "string" } },
            required: ["distance"],
            additionalProperties: false,
          },
          say: [
            { type: "text", text: "What is this?" },
            { type: "image", url: "https://example.com/moon.png" },
            { type: "image", url: "data:image/png;base64,iVBORw0KGgo=" },
          ],
        }),
      );

      const request = JSON.stringify(asked());

      insist(status === "said", "It is asked like every other one.", status);

      for (const [what, sign] of Object.entries(SIGNS)) {
        insist(request.includes(sign), `${what} is in the request.`, request);
      }
    }
  },

  "a model that calls a tool gets the result, and then it answers": async (
    create,
  ) => {
    if (play(create, "said").model.tools !== true) {
      return;
    }

    const ways: { look: Toolbox["look"]; partial?: () => void }[] = [
      { look: "may" },
      { look: "may", partial: () => {} },
      { look: "must" },
    ];

    for (const { look, ...more } of ways) {
      const { asked, model } = play(create, "called");
      const list = [{ ...TOOL, name: CALL.name }];

      const said = await model.ask(
        createTestQuestion({
          ...more,
          tools: { list, rounds: [], look },
        }),
      );

      insist(said.status === "called", 'It says "called".', readSaid(said));

      const { calls } = said;
      // A tape keeps it in a file.
      const turn: unknown = JSON.parse(JSON.stringify(said.turn));

      insist(
        isAlike(
          calls.map(({ input, name }) => ({ name, input })),
          [CALL],
        ),
        "The call is the one of the model.",
        calls,
      );
      insist(
        asked().length === 1,
        "It runs no tool, and does not go on.",
        asked().length,
      );
      verifyCost(said);

      const results = calls.map(({ id, name }) => ({
        id,
        name,
        text: "It rains.",
      }));

      const end = await model.ask(
        createTestQuestion({
          ...more,
          tools: {
            list,
            rounds: [{ turn, results }],
            look: "done",
          },
        }),
      );

      insist(
        end.status === "said" && isAlike(end.value, VALUE),
        "The model gets its own words and the result, and answers.",
        end,
      );
      insist(
        asked().length === 2,
        "Every round is one request.",
        asked().length,
      );
      verifyCost(end);
    }
  },

  "a stop reaches the provider": async (create) => {
    const { asked, isStopped, model } = play(create, "silent");
    const stop = new AbortController();

    // What it says or throws then is of no interest to anybody.
    const ignore = () => null;

    model.ask(createTestQuestion({ signal: stop.signal })).then(ignore, ignore);

    await waitUntil(() => asked().length > 0);
    insist(asked().length > 0, "The provider is asked.");
    insist(!isStopped(), "Nobody has stopped it yet.");
    stop.abort();
    await waitUntil(isStopped);

    insist(
      isStopped(),
      "The provider hears of it, or it goes on writing, and that is paid.",
    );
  },
};
