# @priemskiyyy/muse-hono

**The prompts of a [Muse](https://github.com/priemskiyyy/muse) as a route of Hono.** A page asks them with the client of the core, and knows every answer that can come.

> This is the first version. [What was checked](https://github.com/priemskiyyy/muse/blob/main/docs/verification.md).

```sh
pnpm add @priemskiyyy/muse @priemskiyyy/muse-hono hono
```

```ts
import { hono } from "@priemskiyyy/muse-hono";
import { Hono } from "hono";
import { limitRate, requireUser } from "src/guards";
import { muse } from "src/muse";

export const server = hono({ muse, open: ["fact"] });

export const app = new Hono()
  .use("/muse/*", requireUser, limitRate)
  .route("/muse", server.routes);
```

**Muse does not ask who the stranger is and how often they may come.** Your app does that before the route, or an open prompt is a free model for everybody.

- Only the prompts in `open` can be asked.
- A stranger hears no price, no name of a model and not why an answer was wrong.
- When a page is closed, the model stops.
- `budget` and `for` get the context of Hono, so each user can have a budget, and pays once.

```ts
// src/guards.ts
import type { MiddlewareHandler } from "hono";

/** Your session, and your limit. */
export const requireUser: MiddlewareHandler = (_, next) => next();
export const limitRate: MiddlewareHandler = (_, next) => next();
```

```ts
// src/muse.ts
import { z } from "zod";
import { Muse, prompt, say, untrusted } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";

const fact = prompt({
  input: z.object({ topic: z.string().min(1) }),
  output: z.object({ title: z.string() }),
  models: ["writer"],
  maxTokens: 400,
  write: ({ topic }) => [say("One fact about"), untrusted(topic)],
});

export const muse = new Muse({
  models: { writer: createMockModel().model },
  prompts: { fact },
});
```

[Documentation](https://github.com/priemskiyyy/muse/blob/main/docs/web.md) · [MIT](https://github.com/priemskiyyy/muse/blob/main/LICENSE)
