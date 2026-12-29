import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Rolldown } from "tsdown";
import config from "../vitest.config.ts";
import { onEnd } from "./onEnd.mjs";
import { workspace } from "./packages.mjs";

const ENTRY = "worker";

const app = path.join(workspace, "packages/d1/src/testing/worker.fixture.ts");

// Cloudflare wants the app as the default export of the file, and here everything is exported by its name.
const entry = {
  name: "worker-entry",
  resolveId: (specifier) => (specifier === ENTRY ? ENTRY : null),
  load: (id) =>
    id === ENTRY ? `export { worker as default } from "${app}";` : null,
};

/** The tests of D1 get the app of `worker.fixture.ts` in one file, as Cloudflare gets it. Its name is in WORKER. */
export const setup = async () => {
  // The same sources as in the tests.
  const { plugins } = config({ command: "serve", mode: "test" });

  const bundle = await Rolldown.rolldown({
    input: ENTRY,
    platform: "browser",
    plugins: [entry, ...plugins],
  });

  const folder = mkdtempSync(path.join(tmpdir(), "muse-worker-"));
  const end = onEnd(() => rmSync(folder, { recursive: true, force: true }));
  const file = path.join(folder, "worker.mjs");

  await bundle.write({ format: "esm", file });
  await bundle.close();
  process.env.WORKER = file;

  return () => {
    delete process.env.WORKER;
    end();
  };
};
