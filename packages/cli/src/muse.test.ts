import { execFile } from "node:child_process";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { afterEach, expect, test } from "vitest";

// It starts Node itself, and a busy machine needs a while for that.
const LONG = 60_000;

const toPath = (file: string) => fileURLToPath(new URL(file, import.meta.url));

const toCommand = (...words: string[]) => [
  process.execPath,
  "--import",
  toPath("../../../scripts/resolve-sources.mjs"),
  toPath("./muse.ts"),
  ...words,
];

/** Runs the program itself, as somebody does in the folder of the app. */
const typeIn = (folder: string, line: string) =>
  new Promise<string[]>((resolve) => {
    const [program = "", ...words] = toCommand(...line.split(" "));

    const child = execFile(
      program,
      words,
      { cwd: toPath(folder) },
      (_, stdout, stderr) => {
        resolve([
          ...`${stdout}${stderr}`.trimEnd().split("\n"),
          `ends with ${child.exitCode}`,
        ]);
      },
    );
  });

const type = (line: string) => typeIn("./testing/shop", line);

afterEach(() => {
  for (const name of ["tape", "eval"]) {
    rmSync(toPath(`./testing/shop/muse.${name}.json`), { force: true });
  }
});

test(
  "it works in the folder of an app",
  async () => {
    expect((await type("ask fact --topic space --most 1")).slice(0, 5)).toEqual(
      [
        "{",
        '  "title": "Moon",',
        '  "text": "It drifts away."',
        "}",
        "done, for $0.0003",
      ],
    );
    expect(await type("ask fact --topic space")).toContain("ends with 2");
    expect(await type("record --most 1")).toEqual([
      "fact: 2 good.",
      "writeFact: 1 good.",
      "2 new answers for $0.0006. muse.tape.json has 2.",
      "ends with 0",
    ]);
    expect(await type("eval --tape")).toContain("fact: 2 good, from the tape.");
    expect(await type("attack")).toEqual([
      "Whatever a model does wrong, nothing throws.",
      "ends with 0",
    ]);
    expect(await type("stress writeFact --times 20")).toEqual([
      "writeFact: 20 histories, and nothing went wrong.",
      "ends with 0",
    ]);
    expect(await type("cost")).toEqual(["$0.00 in 7d.", "ends with 0"]);
  },
  LONG,
);

test(
  "it reads what stands in a file, and says so when a variable is missing",
  async () => {
    const missing = await typeIn("./testing/env", "cost");

    expect(missing.join("\n")).toContain(
      "muse.config.ts cannot be loaded: MUSE_KEY is missing",
    );
    expect(missing.join("\n")).toContain("--env .env");
    expect(missing.at(-1)).toBe("ends with 2");

    expect(await typeIn("./testing/env", "cost --env app.env")).toEqual([
      "$0.00 in 7d.",
      "ends with 0",
    ]);
  },
  LONG,
);

test(
  "it does not mind when nobody reads on",
  async () => {
    const { stderr } = await promisify(execFile)(
      "bash",
      ["-c", 'set -o pipefail; "$0" "$@" | true', ...toCommand("--help")],
      { cwd: toPath("./testing/shop") },
    );

    expect(stderr).toBe("");
  },
  LONG,
);
