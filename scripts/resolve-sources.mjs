import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// For a test that starts a server of its own: `node --import scripts/resolve-sources.mjs file.ts`. Node takes the types away by itself. Here it learns that `src/one` belongs to the package that asks, and that the packages of this workspace are read as they are written, and not as they were built.

const packages = fileURLToPath(new URL("../packages", import.meta.url));

const findSource = (specifier, importer) => {
  if (specifier.startsWith("src/")) {
    const home = importer.slice(0, importer.lastIndexOf("/src/"));

    return path.join(home, `${specifier}.ts`);
  }

  const [, name = "core", entry = "index"] =
    specifier.match(/^@priemskiyyy\/muse(?:-(\w+))?(?:\/(\w+))?$/) ?? [];

  return path.join(packages, name, "src", `${entry}.ts`);
};

registerHooks({
  resolve: (specifier, context, next) => {
    if (
      !/^(?:src\/|@priemskiyyy\/muse)/.test(specifier) ||
      context.parentURL === undefined
    ) {
      return next(specifier, context);
    }

    const file = findSource(specifier, fileURLToPath(context.parentURL));

    return next(pathToFileURL(file).href, context);
  },
});
