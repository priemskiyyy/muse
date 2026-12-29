import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import type { Plugin, TestProjectConfiguration } from "vitest/config";

const packages = fileURLToPath(new URL("packages", import.meta.url));
const tools = fileURLToPath(new URL("tools", import.meta.url));

const entries: { [specifier: string]: string } = {
  "@priemskiyyy/d1": path.join(tools, "d1/src/index.ts"),
  "@priemskiyyy/muse": path.join(packages, "core/src/index.ts"),
  "@priemskiyyy/muse/client": path.join(packages, "core/src/client.ts"),
  "@priemskiyyy/muse/mock": path.join(packages, "core/src/mock.ts"),
  "@priemskiyyy/muse/server": path.join(packages, "core/src/server.ts"),
  "@priemskiyyy/muse/testing": path.join(packages, "core/src/testing.ts"),
  "@priemskiyyy/muse-ai": path.join(packages, "ai/src/index.ts"),
  "@priemskiyyy/muse-cli": path.join(packages, "cli/src/index.ts"),
  "@priemskiyyy/muse-d1": path.join(packages, "d1/src/index.ts"),
  "@priemskiyyy/muse-devtools": path.join(packages, "devtools/src/index.ts"),
  "@priemskiyyy/muse-devtools/react": path.join(
    packages,
    "devtools/src/react.ts",
  ),
  "@priemskiyyy/muse-devtools/server": path.join(
    packages,
    "devtools/src/server.ts",
  ),
  "@priemskiyyy/muse-effect": path.join(packages, "effect/src/index.ts"),
  "@priemskiyyy/muse-hono": path.join(packages, "hono/src/index.ts"),
  "@priemskiyyy/muse-postgres": path.join(packages, "postgres/src/index.ts"),
  "@priemskiyyy/muse-purse": path.join(packages, "purse/src/index.ts"),
  "@priemskiyyy/muse-react": path.join(packages, "react/src/index.ts"),
  "@priemskiyyy/muse-tanstack": path.join(packages, "tanstack/src/index.ts"),
};

// Tests run on the sources, so that nobody tests a build of yesterday. `src/utils/Muse` belongs to the package whose `/src/` folder holds the importer.
const sources: Plugin = {
  name: "muse-package-sources",
  enforce: "pre",
  resolveId(specifier, importer) {
    const entry = entries[specifier];

    if (entry !== undefined) {
      return entry;
    }

    const boundary = importer?.lastIndexOf("/src/") ?? -1;

    if (!specifier.startsWith("src/") || boundary < 0) {
      return null;
    }

    const file = `${importer?.slice(0, boundary)}/${specifier}`;
    const extension = [".ts", ".tsx"].find((one) => existsSync(file + one));

    if (extension === undefined) {
      return null;
    }

    return file + extension;
  },
};

/** What `scripts/verify-snippets.mjs` writes there from the README and the documentation, after it compiled. */
const SNIPPETS = [".artifacts/snippets/**/src/**/*.test.{ts,tsx}"];

/** These ask real models, and cost real money. Nothing runs them by itself. */
const REAL_TESTS = "tests/real/src/**/*.test.ts";

const TESTS = "packages/*/src/**/*.test.{ts,tsx}";
/** These get a PostgreSQL. */
const POSTGRES_TESTS = "packages/postgres/src/**/*.test.ts";
/** These get the runtime of Cloudflare, with a D1 in it. */
const WORKERD_TESTS = "packages/d1/src/**/*.test.ts";

/** What runs with a `--mode` of its own, and never by itself. */
const MODES: { [mode: string]: TestProjectConfiguration[] } = {
  snippets: [{ extends: true, test: { name: "snippets", include: SNIPPETS } }],
  real: [
    {
      extends: true,
      test: { name: "real", include: [REAL_TESTS], testTimeout: 180_000 },
    },
  ],
};

export default defineConfig(({ mode }) => ({
  plugins: [sources],
  test: {
    globals: false,
    allowOnly: false,
    restoreMocks: true,
    // A small runner has two processors, and some laws play hundreds of histories.
    testTimeout: 60_000,
    // The default is one second, and then a test depends on how fast the machine is.
    expect: { poll: { timeout: 20_000 } },
    projects: MODES[mode] ?? [
      {
        extends: true,
        test: {
          name: "units",
          include: [TESTS],
          exclude: [POSTGRES_TESTS, WORKERD_TESTS],
        },
      },
      {
        extends: true,
        test: {
          name: "postgres",
          include: [POSTGRES_TESTS],
          globalSetup: "./scripts/vitest-postgres.mjs",
          hookTimeout: 60_000,
        },
      },
      {
        extends: true,
        test: {
          name: "workerd",
          include: [WORKERD_TESTS],
          globalSetup: "./scripts/vitest-workerd.mjs",
          hookTimeout: 60_000,
        },
      },
    ],
    coverage: {
      provider: "v8",
      reportsDirectory: ".artifacts/coverage",
      include: ["packages/**/src/**/*.{ts,tsx}"],
      exclude: [
        "**/*.test.{ts,tsx}",
        "**/*.fixture.{ts,tsx}",
        "**/*.contracts.{ts,tsx}",
        "**/types/**",
        "**/muse.config.ts",
        // The program itself. `muse.test.ts` starts it, as somebody does who types it, and what runs in another process is not counted here.
        "packages/cli/src/muse.ts",
      ],
      reporter: ["text", "json-summary"],
      thresholds: {
        lines: 100,
        statements: 100,
        functions: 100,
        branches: 100,
      },
    },
  },
}));
