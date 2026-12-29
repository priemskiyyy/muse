# Packed siblings

`muse-purse` is tested over the real [Purse](https://github.com/priemskiyyy/purse), and this folder holds it as `pnpm pack` writes it. Only the workspace uses this file, for its tests: no package ships it.

**It can go from 2026-12-29 on.** Purse 0.1.0 came to npm on 2026-12-28, with the same code as this file, and `minimumReleaseAge` installs nothing that is younger than a day. After that, write `0.1.0` instead of the `file:` entries in `packages/purse/package.json` and `tools/docs/package.json`, install it from npm in `scripts/verify-packages.mjs`, and delete this folder.

```sh
node scripts/refresh-siblings.mjs ../purse
```

packs it again from a clean checkout of Purse, and writes below where it came from.

## Packed

From commit `1e6175ee3e5d3799c6a7868871157818d266e822` of 2026-12-26.

| Package              | File                    |
| -------------------- | ----------------------- |
| `@priemskiyyy/purse` | `priemskiyyy-purse.tgz` |
