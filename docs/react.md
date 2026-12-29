---
title: React
description: "A hook that shows an answer while it grows, stops the model when somebody leaves, and knows every state that there is."
---

# React

```sh
pnpm add @priemskiyyy/muse @priemskiyyy/muse-react
```

Make the client once, and register it, so that the hooks know your prompts:

```tsx
// src/muse.tsx
import { createClient } from "@priemskiyyy/muse/client";
import { MuseProvider } from "@priemskiyyy/muse-react";
import type { ReactNode } from "react";
import type { server } from "src/server";

const muse = createClient<typeof server>({ url: "/muse" });

declare module "@priemskiyyy/muse-react" {
  interface Register {
    muse: typeof muse;
  }
}

export const Providers = ({ children }: { children: ReactNode }) => (
  <MuseProvider muse={muse}>{children}</MuseProvider>
);
```

Where `server` comes from is on the page about [the route](./web.md).

## A screen

```tsx
import { usePrompt } from "@priemskiyyy/muse-react";
import type { PromptState } from "@priemskiyyy/muse-react";
import { match } from "ts-pattern";

const Answer = ({ state }: { state: PromptState<"fact"> }) =>
  match(state)
    .with({ status: "idle" }, () => null)
    .with({ status: "writing" }, ({ partial }) => (
      <article aria-busy>
        <h2>{partial?.title}</h2>
        <p>{partial?.text}</p>
      </article>
    ))
    .with({ status: "done" }, ({ data }) => (
      <article>
        <h2>{data.title}</h2>
        <p>{data.text}</p>
      </article>
    ))
    .with({ status: "refused" }, () => <p>Ask for something else.</p>)
    .with({ status: "bad input" }, ({ issues }) => <p>{issues.join()}</p>)
    .with({ status: "unavailable" }, ({ again }) => (
      <p>Try again in {again.in}.</p>
    ))
    .with({ status: "stopped" }, () => <p>Stopped.</p>)
    .with(
      { status: "invalid" },
      { status: "cut off" },
      { status: "too expensive" },
      () => <p>No fact today.</p>,
    )
    .exhaustive();

export const Fact = () => {
  const { ask, state, stop } = usePrompt("fact");

  return (
    <section>
      <button onClick={() => ask({ topic: "space" })}>Ask</button>
      {state.status === "writing" ? <button onClick={stop}>Stop</button> : null}
      <Answer state={state} />
    </section>
  );
};
```

- **`partial` is not checked.** It is what the model has written so far, and every field may be missing. `data` is checked.
- **`isRestarted`** is in `writing` when a second model began from the beginning. Say so, or the text just disappears.
- `reset()` brings the screen back to `idle`.
- A handler can stay as it is while the answer grows: `ask`, `stop` and `reset` are the same functions at every render.

## Whoever leaves pays for nothing

When the screen is gone, the model on your server stops. The same is true for a new question, for a closed tab, and for a screen that `Activity` hides. `StrictMode` stops nothing.

It stops a moment after the screen is gone, and not at once, because `StrictMode` takes every screen away and brings it back. A test waits for it: `await expect.poll(() => mock.asked[0]?.signal.aborted).toBe(true)`.

`ask` on a screen that is gone does nothing. That happens when a handler waited for something else first.

## When you need the client itself

`useMuse()` gives it, for a question that no screen watches.

```tsx
import { useMuse } from "@priemskiyyy/muse-react";

export const useTitle = () => {
  const { ask } = useMuse();

  return async (topic: string) => {
    const answer = await ask.fact({ topic });

    return answer.status === "done" ? answer.data.title : topic;
  };
};
```

## Tests and stories

`createMockClient` is a client without a server. You say what comes, and nothing depends on a clock.

```tsx
import { createMockClient } from "@priemskiyyy/muse/mock";
import { createPublicAnswers } from "@priemskiyyy/muse/testing";
import { MuseProvider } from "@priemskiyyy/muse-react";
import { Fact } from "src/Fact";
import type { server } from "src/server";

const mock = createMockClient<typeof server>();

export const story = (
  <MuseProvider muse={mock.muse}>
    <Fact />
  </MuseProvider>
);

// After somebody has asked:
mock.write("fact", { title: "Mo" });
mock.write("fact", { title: "Moon", text: "It dri" });
mock.answer("fact", {
  status: "done",
  data: { title: "Moon", text: "It drifts away." },
});

mock.asked; // []

// One of every kind, for a story for each of them.
export const answers = createPublicAnswers({ title: "Moon", text: "" });
```

`mock.asked` has each question with its `signal`, so a test can see that leaving stops it.

```tsx
// src/Fact.tsx
import { usePrompt } from "@priemskiyyy/muse-react";

export const Fact = () => <p>{usePrompt("fact").state.status}</p>;
```

```ts
// src/server.ts
import { z } from "zod";
import { Muse, prompt, say, untrusted } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { serve } from "@priemskiyyy/muse/server";

const fact = prompt({
  input: z.object({ topic: z.string().min(1) }),
  output: z.object({ title: z.string(), text: z.string() }),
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
