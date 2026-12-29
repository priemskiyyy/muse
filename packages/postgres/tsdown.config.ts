import { defineConfig } from "tsdown";

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/drizzle.ts",
    "src/kysely.ts",
    "src/pg.ts",
    "src/pglite.ts",
  ],
  format: ["esm"],
  target: "es2022",
  platform: "neutral",
  dts: true,
  unbundle: true,
  // Its few lines ship inside, so nobody has to install it. Any other package that gets in fails the build.
  deps: { onlyBundle: ["@priemskiyyy/noon"] },
  // Its license has to go along with every copy.
  copy: [{ from: "node_modules/@priemskiyyy/noon/LICENSE", to: "dist/noon" }],
  outputOptions: {
    // Without this it lies under the path of pnpm, which has the version in it.
    entryFileNames: ({ name }) =>
      `${name.replace(/^node_modules\/.*\/noon\/dist\//, "noon/")}.js`,
  },
  clean: true,
  sourcemap: true,
});
