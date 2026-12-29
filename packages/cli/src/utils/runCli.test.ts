import { openShop } from "src/testing/openShop.fixture";
import { runCli } from "src/utils/runCli";
import { expect, test } from "vitest";

const refuse = () => {
  throw new Error("nobody asked for the app");
};

test.each([[[]], [["--help"]], [["ask", "--help"]]])(
  "it says what there is for %j, and needs no app for that",
  async (args) => {
    const said: string[] = [];

    const code = await runCli(args, {
      say: (line) => {
        said.push(line);
      },
      complain: refuse,
      confirm: refuse,
      load: refuse,
    });

    expect(said.join()).toContain("muse ask fact --topic space");
    expect(said.join()).toContain("export default config({");
    expect(code).toBe(0);
  },
);

test.each([
  [
    ["aks", "fact"],
    'there is no command "aks". There is ask, record, eval, attack, stress and cost.',
  ],
  [["ask"], "write it like this: muse ask fact --topic space [--most 0.01]"],
  [["cost", "fact"], "write it like this: muse cost [--last 7d]"],
  [
    ["cost", "--most", "1"],
    "there is no --most here. Write it like this: muse cost [--last 7d]",
  ],
  [
    ["attack", "--topic", "x", "--seed", "1"],
    "there is no --seed and --topic here. Write it like this: muse attack [writeFact]",
  ],
  [
    ["cost", "--last", "week"],
    '"week" is no number of days. Write it like 7d.',
  ],
  [["cost", "--last", "0d"], '"0d" is no number of days. Write it like 7d.'],
  [["stress", "--times", "1e3"], '"1e3" is no whole number from 1 on.'],
  [["stress", "--times", "0"], '"0" is no whole number from 1 on.'],
  [
    ["stress", "--seed", "9007199254740993"],
    '"9007199254740993" is no whole number from 1 on.',
  ],
  [
    ["record", "--most", "0,50"],
    '"0,50" is no amount. Write dollars, as in 0.50.',
  ],
  [
    ["eval"],
    "this asks real models. Say what it may cost, in dollars, such as --most 0.50.",
  ],
])("%j is refused, and nobody is asked", async (args, message) => {
  const { type, writer } = openShop({
    examples: { fact: [{ topic: "space" }] },
    runs: { writeFact: ({ ask }) => ask.fact({ topic: "space" }) },
  });

  expect(await type(...args)).toEqual([`! muse: ${message}`, "ends with 2"]);
  expect(writer.asked).toEqual([]);
});

test("a flag without its value says so", async () => {
  const [said, end] = await openShop().type("cost", "--last");

  expect(said).toContain("--last");
  expect(end).toBe("ends with 2");
});

test.each([undefined, null, 1, {}, { muse: null }, { muse: { ask: {} } }])(
  "it says what is missing when the config exports %j",
  async (exported) => {
    expect(await openShop().typeWith(exported, ["cost"])).toEqual([
      "! muse: the config exports no `Muse`. Write: export default config({ muse });",
      "ends with 2",
    ]);
  },
);

test("the database is closed, also when something went wrong", async () => {
  const { countClosed, type } = openShop();

  await type("cost");
  await type("ask", "fcat");

  expect(countClosed()).toBe(2);
});

test("an app without anything to close", async () => {
  const { muse, typeWith } = openShop();

  expect(await typeWith({ muse }, ["cost"])).toEqual([
    "$0.00 in 7d.",
    "ends with 0",
  ]);
});

test("a database that is down is not something to look at, but trouble", async () => {
  const { type } = openShop({
    costs: {
      add: async () => {},
      read: async () => {
        throw new Error("Failed query", {
          cause: Object.assign(new Error(""), { code: "ECONNREFUSED" }),
        });
      },
    },
  });

  expect(await type("cost")).toEqual([
    "! muse: Failed query: ECONNREFUSED",
    "ends with 2",
  ]);
});

test("what went wrong gives no orders to the terminal, and what caused it gives none", async () => {
  const evil = "down\u001B[2J\u202Eevil";

  const { type } = openShop({
    costs: {
      add: async () => {},
      read: async () => {
        throw new Error(evil, { cause: new Error(evil) });
      },
    },
  });

  expect(await type("cost")).toEqual([
    "! muse: down [2J evil: down [2J evil",
    "ends with 2",
  ]);
});

test("what a model writes gives no orders to the terminal, and hides nothing", async () => {
  const { type, writer } = openShop();
  const evil = "Moon\u001B[2J\u202Eevil";

  writer.say(evil);
  writer.say(evil);

  expect(await type("ask", "title", "text", "--most", "1")).toContain(
    "Moon [2J evil",
  );

  const [json = ""] = await type(
    "ask",
    "title",
    "text",
    "--most",
    "1",
    "--json",
  );

  expect(json).toContain("Moon\\u001b[2J\\u202eevil");
  expect(JSON.parse(json)).toMatchObject({ status: "done", data: evil });
});

test("a database that does not close changes nothing about the answer", async () => {
  const { muse, typeWith } = openShop();

  const close = () => {
    throw new Error("the connection is gone");
  };

  expect(await typeWith({ muse, close }, ["cost"])).toEqual([
    "$0.00 in 7d.",
    "! muse: `close` of the config threw the connection is gone",
    "ends with 0",
  ]);
  expect(await typeWith({ muse, close }, ["ask", "fcat"])).toEqual([
    "! muse: `close` of the config threw the connection is gone",
    '! muse: there is no prompt "fcat". There is fact, title and day.',
    "ends with 2",
  ]);
});

test("a field with the name of a flag has to stand in JSON", async () => {
  expect(await openShop().type("ask", "fact", "--last", "3")).toEqual([
    "! muse: there is no --last here. When that is a field of the question, write all of it as JSON: muse ask fact --topic space [--most 0.01]",
    "ends with 2",
  ]);
});
