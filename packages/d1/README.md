# @priemskiyyy/muse-d1

**Kept answers of [Muse](https://github.com/priemskiyyy/muse) in D1 of Cloudflare.** One `for` is paid once, in however many Workers.

> Not published yet. It waits for `@priemskiyyy/d1`, which is not there either. [What was checked](https://github.com/priemskiyyy/muse/blob/main/docs/verification.md).

```sh
pnpm add @priemskiyyy/muse @priemskiyyy/muse-d1 @priemskiyyy/d1
```

```ts
import type { D1Database } from "@cloudflare/workers-types";
import { d1 } from "@priemskiyyy/muse-d1";

// new Muse({ models, prompts, store: createStore(env) }), for each request.
export const createStore = (env: { DB: D1Database }) => d1({ db: env.DB });
```

- `schema` is the table, for a migration of yours.
- Every call is one statement, and D1 does each of those whole or not at all.
- The table has the answer and a fingerprint of the question, and never the question.
- `store.forget(before)` deletes what is old, and nothing that runs.

[Documentation](https://github.com/priemskiyyy/muse/blob/main/docs/stores.md) · [MIT](https://github.com/priemskiyyy/muse/blob/main/LICENSE)
