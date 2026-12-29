# @priemskiyyy/muse-devtools

**A panel for your page that shows every question of a [Muse](https://github.com/priemskiyyy/muse):** how it ended, which models were asked, what it cost and how long it took. It is for you, and not for your users.

> This is the first version. [What was checked](https://github.com/priemskiyyy/muse/blob/main/docs/verification.md).

```sh
pnpm add -D @priemskiyyy/muse @priemskiyyy/muse-devtools
```

On your server:

```ts
import { watch } from "@priemskiyyy/muse-devtools/server";
import { muse } from "src/muse";

const devtools = watch({
  muse,
  allow: () => process.env["NODE_ENV"] === "development",
});

export const GET = (request: Request) => devtools(request);
```

In your page:

```ts
import { MuseDevtools } from "@priemskiyyy/muse-devtools";

new MuseDevtools({ url: "/muse-devtools" }).mount(document.body);
```

- **`allow` has no default,** because the panel says the names of your models and what you pay. Everybody else gets a 404.
- It shows no text of a question or an answer. It only reads `muse.diagnostics`, and those have none.
- `@priemskiyyy/muse-devtools/react` has the same as a component.
- It lives in a shadow root, so it changes nothing of your page.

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

[Documentation](https://github.com/priemskiyyy/muse/blob/main/docs/devtools.md) · [MIT](https://github.com/priemskiyyy/muse/blob/main/LICENSE)
