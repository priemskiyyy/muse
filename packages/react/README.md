# @priemskiyyy/muse-react

**An answer of a model on a screen, while it grows.** The hook for [Muse](https://github.com/priemskiyyy/muse).

> This is the first version. It ran on one iPhone and on one Android phone, with a model that was played. [What was checked](https://github.com/priemskiyyy/muse/blob/main/docs/verification.md).

```sh
pnpm add @priemskiyyy/muse @priemskiyyy/muse-react
```

```tsx
import { createClient } from "@priemskiyyy/muse/client";
import { MuseProvider, usePrompt } from "@priemskiyyy/muse-react";
import type { server } from "src/server";

const muse = createClient<typeof server>({ url: "/muse" });

declare module "@priemskiyyy/muse-react" {
  interface Register {
    muse: typeof muse;
  }
}

const Fact = () => {
  const { ask, state, stop } = usePrompt("fact");

  if (state.status === "writing") {
    return <button onClick={stop}>{state.partial?.title ?? "Stop"}</button>;
  }

  if (state.status === "done") {
    return <p>{state.data.title}</p>;
  }

  return <button onClick={() => ask({ topic: "space" })}>Ask</button>;
};

export const App = () => (
  <MuseProvider muse={muse}>
    <Fact />
  </MuseProvider>
);
```

- `state` is one of a closed list, so `match(state).exhaustive()` finds the case that you forgot.
- Whoever leaves the screen, asks again or closes the tab stops the model on the server.
- `StrictMode`, a page from the server and `Activity` are tested in a real browser.
- `createMockClient` of `@priemskiyyy/muse/mock` plays the server in a test or a story.

```ts
// src/server.ts
import { z } from "zod";
import { Muse, prompt, say, untrusted } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { serve } from "@priemskiyyy/muse/server";

const fact = prompt({
  input: z.object({ topic: z.string().min(1) }),
  output: z.object({ title: z.string() }),
  models: ["writer"],
  maxTokens: 400,
  write: ({ topic }) => [say("One fact about"), untrusted(topic)],
});

const muse = new Muse({
  models: { writer: createMockModel().model },
  prompts: { fact },
});

export const server = serve({ muse, open: ["fact"] });
```

[Documentation](https://github.com/priemskiyyy/muse/blob/main/docs/react.md) · [MIT](https://github.com/priemskiyyy/muse/blob/main/LICENSE)
