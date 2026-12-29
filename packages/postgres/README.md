# @priemskiyyy/muse-postgres

**Kept answers of [Muse](https://github.com/priemskiyyy/muse) in your PostgreSQL.** One `for` is paid once, on however many servers.

> This is the first version. [What was checked](https://github.com/priemskiyyy/muse/blob/main/docs/verification.md).

```sh
pnpm add @priemskiyyy/muse @priemskiyyy/muse-postgres
```

```ts
import { postgres, schema } from "@priemskiyyy/muse-postgres";
import postgresjs from "postgres";

const sql = postgresjs("postgres://localhost/shop");

// In a migration of yours.
await sql.unsafe(schema);

// new Muse({ models, prompts, store })
export const store = postgres({ sql });
```

- It speaks through the client that you have: postgres.js or Bun as above, `/pg`, `/drizzle`, `/kysely`, `/pglite`, and anything else with a `driver`.
- Every call is one statement, so it needs no transaction.
- The table has the answer and a fingerprint of the question, and never the question.
- `store.forget(before)` deletes what is old, and nothing that runs.

[Documentation](https://github.com/priemskiyyy/muse/blob/main/docs/stores.md) · [MIT](https://github.com/priemskiyyy/muse/blob/main/LICENSE)
