import {
  closeSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readFileSync,
  rmdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import nodeModule from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";
import { createTerminal } from "src/utils/internal/createTerminal";
import { readTape } from "src/utils/internal/readTape";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

let folder = "";

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "muse-cli-"));
});

afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

const place = (name: string, text: string) => {
  writeFileSync(path.join(folder, name), text);
};

const collect = (stream: PassThrough) => {
  const parts: string[] = [];

  stream.on("data", (part: Buffer) => {
    parts.push(part.toString());
  });

  return () => parts.join("");
};

const open = (isAttended = true) => {
  const [input, output, problems] = [
    new PassThrough(),
    new PassThrough(),
    new PassThrough(),
  ];

  return {
    input,
    readOutput: collect(output),
    readProblems: collect(problems),
    terminal: createTerminal(folder, { input, output, problems, isAttended }),
  };
};

const NOTHING = { config: undefined, env: undefined };

test("the answer goes one way, and everything else the other", async () => {
  const { readOutput, readProblems, terminal } = open();

  terminal.say("done");
  terminal.complain("$0.01 at most");

  await expect.poll(readOutput).toBe("done\n");
  expect(readProblems()).toBe("$0.01 at most\n");
});

test.each([
  ["y", true],
  ["YES", true],
  [" y ", true],
  ["", false],
  ["n", false],
  ["yellow", false],
])("%j to a question is %j", async (word, isSure) => {
  const { input, readOutput, readProblems, terminal } = open();
  const answer = terminal.confirm("Ask?");

  input.write(`${word}\n`);

  expect(await answer).toBe(isSure);
  expect(readProblems()).toContain("Ask? [y/N]");
  // A program that reads the answer finds no question in it.
  expect(readOutput()).toBe("");
});

test("where nobody sits, nobody is asked", async () => {
  const { readProblems, terminal } = open(false);

  expect(await terminal.confirm("Ask?")).toBeNull();
  expect(readProblems()).toBe("");
});

test("somebody who leaves has not said yes", async () => {
  const { input, terminal } = open();
  const heard = vi.fn<(isSure: boolean | null) => void>();
  const answer = terminal.confirm("Ask?").then(heard);

  input.end();

  // It once waited forever here, so nothing awaits it before it has come.
  await expect.poll(() => heard.mock.lastCall).toEqual([false]);
  await answer;
});

test("it finds the config of the folder, and what lies beside it", async () => {
  place("muse.config.mjs", "export default { muse: 1 };");
  place("muse.tape.json", "[1]");

  const { files, module } = await open().terminal.load(NOTHING);

  expect(module).toMatchObject({ default: { muse: 1 } });
  expect(files.read("muse.tape.json")).toEqual([1]);
  expect(files.read("muse.eval.json")).toBeNull();

  files.update("muse.eval.json", () => ({ fact: 1 }));
  expect(files.read("muse.eval.json")).toEqual({ fact: 1 });

  place("muse.tape.json", "[1");
  expect(() => readTape(files)).toThrow("muse.tape.json cannot be read: ");
});

test("whoever reads a file while it is written has the old one as a whole", async () => {
  place("muse.config.mjs", "export default { muse: 1 };");
  place("muse.tape.json", "[1]");

  const { files } = await open().terminal.load(NOTHING);
  const reader = openSync(path.join(folder, "muse.tape.json"), "r");

  files.update("muse.tape.json", (now) => [now, 2]);

  expect(readFileSync(reader, "utf8")).toBe("[1]");
  expect(files.read("muse.tape.json")).toEqual([[1], 2]);
  closeSync(reader);

  // Nothing is left of what could not be written.
  const blocked = path.join(folder, "muse.eval.json");

  expect(() =>
    files.update("muse.eval.json", () => {
      mkdirSync(blocked);

      return 1;
    }),
  ).toThrow("muse.eval.json");
  rmdirSync(blocked);
  expect(() => files.update("muse.tape.json", () => 1n)).toThrow("BigInt");
  expect(files.read("muse.tape.json")).toEqual([[1], 2]);
  expect(readdirSync(folder)).toEqual(["muse.config.mjs", "muse.tape.json"]);
});

test("it takes the config that it is told", async () => {
  place("other.mjs", "export default 2;");

  const { terminal } = open();

  expect(
    await terminal.load({ config: "other.mjs", env: undefined }),
  ).toMatchObject({ module: { default: 2 } });
  await expect(
    terminal.load({ config: "away.mjs", env: undefined }),
  ).rejects.toThrow("there is no away.mjs in this folder.");
  await expect(terminal.load(NOTHING)).rejects.toThrow(
    "there is no muse.config.ts in this folder. `muse --help` shows one.",
  );
});

test("a config that breaks says why, and what may help", async () => {
  place("muse.config.mjs", 'throw new Error("KEY is missing");');

  await expect(open().terminal.load(NOTHING)).rejects.toThrow(
    /muse\.config\.mjs cannot be loaded: KEY is missing\n.*--env \.env\n.*tsx/,
  );
});

test("a file with the environment is read before the config", async () => {
  place("muse.config.mjs", "export default process.env.MUSE_CLI_TEST;");
  place("app.env", "MUSE_CLI_TEST=here");

  const { terminal } = open();

  try {
    expect(
      await terminal.load({ config: undefined, env: "app.env" }),
    ).toMatchObject({ module: { default: "here" } });
  } finally {
    delete process.env["MUSE_CLI_TEST"];
  }

  await expect(
    terminal.load({ config: undefined, env: "no.env" }),
  ).rejects.toThrow("no.env cannot be read: ENOENT");
});

test("Bun finds the files of an app itself, and Node gets help", async () => {
  place("muse.config.mjs", "export default 1;");

  const register = vi.spyOn(nodeModule, "registerHooks");
  const { versions } = process;

  try {
    await open().terminal.load(NOTHING);
    expect(register).toHaveBeenCalledTimes(1);

    Object.assign(versions, { bun: "1.4.5" });
    await open().terminal.load(NOTHING);
    expect(register).toHaveBeenCalledTimes(1);
  } finally {
    delete versions["bun"];
    register.mockRestore();
  }
});
