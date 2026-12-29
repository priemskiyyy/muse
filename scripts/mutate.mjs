import { execFile } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";
import { stripVTControlCharacters } from "node:util";
import { listMovedBugs } from "./listMovedBugs.mjs";
import { mutants } from "./mutants.mjs";
import { packages, workspace } from "./packages.mjs";

// Plants one bug at a time and asks the tests whether they notice. Works on copies, so a run that is killed leaves no bug in the checkout.
//
// A test that fails now and then would notice every bug. So whoever notices one has to do it twice, and has to be green again without it.
//
//   pnpm test:mutation            all of them
//   pnpm test:mutation budget     those with "budget" in their name, and there may be more than one such word

const wanted = process.argv.slice(2);
// One for each run, or the second would delete what the first one works in.
const folder = path.join(workspace, ".artifacts", `mutation-${process.pid}`);
// Which test noticed a bug the last time. It is only asked first, and has to notice it again. With it a bug takes seconds, and without it half a minute, so it is in the repository: a small runner would need hours.
const memory = path.join(workspace, "scripts/noticed.json");

const noticed = existsSync(memory)
  ? JSON.parse(readFileSync(memory, "utf8"))
  : {};

// A law that notices a bug has to meet the same random histories when it is asked again. Every run has other ones.
const { MUSE_SEED = `${Date.now() % 1_000_000}` } = process.env;

// Some bugs let a test wait for ever. It has to fail by itself, or nobody hears which one it was.
const WAITS = 30_000;

// Whatever takes longer says nothing about the bug.
const LONGEST = 120_000;

/** The first run is there to be green, also on a machine that has a lot to do. */
const PATIENCE = 300_000;

const createCopy = (name) => {
  const copy = path.join(folder, name);

  mkdirSync(copy, { recursive: true });

  for (const entry of ["package.json", "vitest.config.ts", "tsconfig.json"]) {
    cpSync(path.join(workspace, entry), path.join(copy, entry));
  }

  cpSync(path.join(workspace, "scripts"), path.join(copy, "scripts"), {
    recursive: true,
  });

  cpSync(path.join(workspace, "packages"), path.join(copy, "packages"), {
    recursive: true,
    filter: (source) => !/\/(?:node_modules|dist)$/.test(source),
  });

  cpSync(path.join(workspace, "tools/d1"), path.join(copy, "tools/d1"), {
    recursive: true,
    filter: (source) => !/\/(?:node_modules|dist)$/.test(source),
  });

  // pnpm gives every package its own.
  for (const place of [
    ".",
    "tools/d1",
    ...packages.map(({ directory }) => directory),
  ]) {
    const installed = path.join(workspace, place, "node_modules");

    if (existsSync(installed)) {
      symlinkSync(installed, path.join(copy, place, "node_modules"));
    }
  }

  return copy;
};

/** Runs one test again. When its name finds none, that is "missed", and never "noticed". */
const createFilter = (by) => {
  const [, project, test] = by.match(/^\|(\w+)\| (.*)$/s) ?? [];
  const [file, ...names] = test.split(" > ");

  const words = names.map((name) =>
    name.replace(/[$()*+.?[\\\]^{|}]/g, "\\$&"),
  );

  // Vitest joins a group and its tests with a space, and a name may have a ">" of its own.
  return [
    file,
    `--project=${project}`,
    "--testNamePattern",
    `^${words.join(" (?:> )?")}$`,
  ];
};

const runVitest = (copy, options, timeout = LONGEST) =>
  new Promise((resolve) => {
    execFile(
      process.execPath,
      [
        path.join(workspace, "node_modules/vitest/vitest.mjs"),
        "run",
        "--root",
        copy,
        ...(timeout === LONGEST ? [`--testTimeout=${WAITS}`] : []),
        ...options,
      ],
      {
        cwd: copy,
        timeout,
        env: {
          ...process.env,
          CI: "true",
          NO_COLOR: "1",
          TZ: "America/St_Johns",
          MUSE_SEED,
        },
      },
      (error, stdout, stderr) => {
        const output = stripVTControlCharacters(`${stdout}\n${stderr}`);

        // Each line begins with the project of the test, as in "|units| packages/core/...".
        const [, by = ""] =
          output.match(/^ FAIL {1,9}((?:\|\w+\| )?\S.*)$/m) ?? [];

        if (error === null) {
          resolve({ status: "missed" });
        } else if (error.killed) {
          resolve({ status: "endless", output });
        } else if (by.includes(" > ") && /Tests +\d+ failed/.test(output)) {
          resolve({ status: "noticed", by, output });
        } else {
          // A bug that only breaks the build proves nothing about the tests.
          resolve({ status: "broken", output });
        }
      },
    );
  });

/** Stops at the first one that fails. When two fail at the same moment, Vitest names neither, and then all of them have to run. */
const runTests = async (copy, filter = []) => {
  const quick = await runVitest(copy, ["--bail=1", ...filter]);

  if (quick.status !== "broken") {
    return quick;
  }

  return runVitest(copy, filter);
};

const findWhoNotices = async (copy, { name, by = noticed[name] }) => {
  if (by !== undefined) {
    const answer = await runTests(copy, createFilter(by));

    if (answer.status === "noticed") {
      return answer;
    }
  }

  return runTests(copy);
};

const plant = async (copy, mutant) => {
  const { file, before, after } = mutant;
  const target = path.join(copy, file);
  const original = readFileSync(target, "utf8");

  writeFileSync(
    target,
    original.replace(before, () => after),
  );

  let answer;
  let again;

  try {
    answer = await findWhoNotices(copy, mutant);

    if (answer.status !== "noticed") {
      return answer;
    }

    again = await runTests(copy, createFilter(answer.by));
  } finally {
    writeFileSync(target, original);
  }

  const without = await runTests(copy, createFilter(answer.by));

  if (without.status !== "missed") {
    return { ...without, status: "unclear" };
  }

  if (again.status !== "noticed") {
    return { ...answer, status: "lucky" };
  }

  return answer;
};

// Two things at the same moment may go the other way the next time. Then it was luck, and the tests are asked again.
const TRIES = 3;

const plantUntilSure = async (copy, mutant) => {
  let answer = await plant(copy, mutant);

  for (let tries = 1; tries < TRIES && answer.status === "lucky"; tries += 1) {
    answer = await plant(copy, mutant);
  }

  return answer;
};

// Asked first, because the rest takes minutes.
const moved = listMovedBugs();

if (moved.length > 0) {
  console.error(moved.join("\n"));
  process.exit(1);
}

rmSync(folder, { recursive: true, force: true });

const queue = mutants.filter(
  ({ name }) =>
    wanted.length === 0 || wanted.some((part) => name.includes(part)),
);

const total = queue.length;
const failures = [];

const note = ({ name, file }, { status, by, output = "" }) => {
  if (status !== "noticed") {
    failures.push(
      `${status}  ${name} (${file}, MUSE_SEED=${MUSE_SEED})\n${output}`,
    );

    return;
  }

  noticed[name] = by;
  console.log(`noticed  ${name}\n         by ${by}`);
};

const work = async (_, index) => {
  const copy = createCopy(`${index}`);

  const { status, output } = await runVitest(copy, [], PATIENCE);

  if (status === "endless") {
    failures.push("Without any bug the tests take longer than five minutes.");

    return;
  }

  // Every one is noticed by tests that fail anyway.
  if (status !== "missed") {
    failures.push(`Something fails without any bug:\n${output}`);

    return;
  }

  for (;;) {
    const mutant = queue.shift();

    if (mutant === undefined) {
      return;
    }

    const answer = await plantUntilSure(copy, mutant);

    note(mutant, answer);
  }
};

await Promise.all(
  Array.from(
    { length: Math.min(total, Math.max(1, availableParallelism() - 1), 6) },
    work,
  ),
);
rmSync(folder, { recursive: true, force: true });

// In the order of the bugs, and without those that are gone, so that a change here says something.
const known = mutants.flatMap(({ name }) => {
  if (noticed[name] === undefined) {
    return [];
  }

  return [[name, noticed[name]]];
});

writeFileSync(
  memory,
  `${JSON.stringify(Object.fromEntries(known), null, 2)}\n`,
);

if (failures.length > 0 || total === 0) {
  console.error(failures.join("\n") || `No bug is named "${wanted}".`);
  process.exit(1);
}

console.log(`${total} planted bugs, all of them noticed.`);
