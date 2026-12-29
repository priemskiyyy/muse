import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";
import { workspace } from "./packages.mjs";

// ESLint asks TypeScript for the types of everything that it has seen, and never forgets one. For the whole workspace that is more than 4 GB. So every folder gets a process of its own, and the last one takes whatever is left.
const GROUPS = ["packages", "tests", "tools"];

const folders = GROUPS.flatMap((group) =>
  readdirSync(path.join(workspace, group)).map((name) => `${group}/${name}`),
);

const runs = [
  ...folders.map((folder) => [folder, "--no-error-on-unmatched-pattern"]),
  [".", ...GROUPS.flatMap((group) => ["--ignore-pattern", `${group}/**`])],
];

const failed = runs.filter((options) => {
  const { status } = spawnSync(
    process.execPath,
    [
      path.join(workspace, "node_modules/eslint/bin/eslint.js"),
      ...options,
      "--max-warnings",
      "0",
    ],
    { cwd: workspace, stdio: "inherit" },
  );

  return status !== 0;
});

if (failed.length > 0) {
  process.exit(1);
}

console.log(`${runs.length} folders are clean.`);
