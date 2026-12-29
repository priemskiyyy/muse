# Contributing

Use Node 22.18, 24.11 or 26 and the pnpm version in `package.json`. Run `pnpm install --frozen-lockfile`, then `pnpm check` before you submit a change, and read its output.

The tests of the stores start a PostgreSQL of their own, with the programs in `/usr/lib/postgresql`, in `MUSE_POSTGRES_BIN` or in your `PATH`. With `DATABASE_URL` they take yours, and make databases named `muse_test_...` there. [Bun](https://bun.sh) runs one of them. Without it, `pnpm check --without test:bun` leaves that out.

`pnpm check` is everything that the CI runs. [What was checked](docs/verification.md) says what each command proves. `pnpm test:real` is not in it: it asks real models with your keys, for less than a dollar. Run it when you change an adapter or what goes to a model.

**No check asks a real model.** That costs money, so somebody with a key does it by hand, and says before what it may cost at most. Never put a key into a file, a test or a log.

A new check is seen failing once, with a planted bug in `scripts/mutants.mjs`. A mistake that the types refuse belongs into `src/contracts`, with the message that a user gets to read.
