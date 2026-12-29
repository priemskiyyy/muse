# Watch it

A panel in your page shows every question of a `Muse`: how it ended, which models were asked, what it cost and how long it took.

```sh
pnpm add -D @priemskiyyy/muse-devtools
```

Your prompts run on a server, so the panel needs a line to it. `watch` is that line, for every framework that knows `Request` and `Response`.

```ts
import { watch } from "@priemskiyyy/muse-devtools/server";
import { Hono } from "hono";
import { muse } from "src/muse";

const devtools = watch({
  muse,
  allow: () => process.env["NODE_ENV"] === "development",
});

export const app = new Hono().get("/muse-devtools", ({ req }) =>
  devtools(req.raw),
);
```

**`allow` decides who sees it, and it has no default.** The panel says the names of your models and what you pay, and [nobody else should know that](./web.md). It gets the `Request`, so on a server for your team it can look at a session. Everybody else gets a 404. It is asked again every 15 seconds, so whoever leaves the team sees nothing more in a tab that is still open.

Then the panel, in React:

```tsx
import { MuseDevtools } from "@priemskiyyy/muse-devtools/react";
import type { ReactNode } from "react";

export const Layout = ({
  children,
  isInDevelopment,
}: {
  children: ReactNode;
  isInDevelopment: boolean;
}) => (
  <>
    {children}
    {isInDevelopment ? <MuseDevtools url="/muse-devtools" /> : null}
  </>
);
```

Or without a framework:

```ts
import { MuseDevtools } from "@priemskiyyy/muse-devtools";

const devtools = new MuseDevtools({ url: "/muse-devtools" });

devtools.mount(document.body);
```

A `Muse` that runs in the page itself, as in a demo or in Storybook, needs no line: `new MuseDevtools({ muse })`.

## What it shows

- **Questions**, the newest first. Behind each one stands what every model has done, with its tokens, its tools, and the code of the provider when it had no answer. A bad end says what you can do about it.
- **Prompts**: how often each one was asked, how often it was done, what it cost, and how long it takes.
- **Models**: how often each one had an answer, and what went wrong when it had none. A first model that is good half of the time is a model that you pay for twice.

`Only trouble` leaves what somebody should look at. That is also a question that ended well with its second model, because it took longer and may have cost more. Amber marks those.

## What it does not show

No text of a question or an answer. The panel only reads [`muse.diagnostics`](./money.md), and those have none. To see a text, ask with [`muse ask`](./cli.md).

It shows the last hundred questions of one process. What all of them have cost in a month says [`muse cost`](./cli.md).

```ts
// src/muse.ts
import { z } from "zod";
import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";

export const muse = new Muse({
  models: { writer: createMockModel().model },
  prompts: {
    fact: prompt({
      input: z.object({ topic: z.string() }),
      output: z.object({ title: z.string() }),
      models: ["writer"],
      maxTokens: 400,
      write: ({ topic }) => `One fact about ${topic}`,
    }),
  },
});
```
