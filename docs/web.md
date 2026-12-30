---
title: Open it to a page
description: "Let a browser or a phone ask some of your prompts, with Hono or any other framework, and what a stranger gets to hear."
---

# Open it to a page

A page cannot have the key of a provider, so it asks your server. Muse has both halves: a route that opens some of your prompts, and a client that knows their types.

```ts
// src/server.ts
import { hono } from "@priemskiyyy/muse-hono";
import { Hono } from "hono";
import { limitRate, requireUser } from "src/guards";
import { muse } from "src/muse";

export const server = hono({ muse, open: ["fact"] });

export const app = new Hono()
  .use("/muse/*", requireUser, limitRate)
  .route("/muse", server.routes);
```

> **Your app says who may ask, and how often.** Muse does not. An open prompt without `requireUser` and `limitRate` before it is a free model for everybody.

Only what is in `open` can be asked. Another name is a 404, also when your `Muse` has such a prompt.

## The client

```ts
import { createClient } from "@priemskiyyy/muse/client";
import type { server } from "src/server";

const muse = createClient<typeof server>({ url: "/muse" });

const answer = await muse.ask.fact({ topic: "space" });

if (answer.status === "done") {
  console.log(answer.data.title);
}

const run = muse.stream.fact({ topic: "space" });

run.subscribe(() => console.log(run.get()));
```

It takes the **type** of the server and nothing else of it, so no prompt and no name of a model gets into the page. It is 1.7 KB. `ask` and `stream` are the ones that you know from the server, and `stop()` or a `signal` stops the model there, too.

The client never throws. No line, a proxy that answers with a page of its own, a stream that breaks in the middle: all of that is `unavailable`, with a time to come again.

**A line can also die and stay open.** The person walks into a lift, or a server hangs, and nobody says so. A stream that has begun is given up 45 seconds after the last sign of life. The answer is `unavailable` then, and the request ends. The server sends such a sign every 15 seconds, also while the model thinks, so a slow answer is not cut.

`ask` has no such end, and neither has a stream before its response is there. A server that [keeps its answers](#an-answer-that-is-kept) says nothing until it is done, so thinking and dead look the same. Give `ask` a `signal` if nobody should wait that long, or call `stop()`.

An answer goes through JSON. A date arrives as text and the types say so, and a `Map` or a `Set` arrives empty.

Your own code before the route may answer, too, such as a 401 for a person who is logged out. That is `unavailable` with `code: "401"`, and trying again does not help. Look at it where every request goes through:

```ts
import { createClient } from "@priemskiyyy/muse/client";
import type { server } from "src/server";

export const muse = createClient<typeof server>({
  url: "/muse",
  fetch: async (url, options) => {
    const response = await fetch(url, options);

    if (response.status === 401) {
      location.assign("/login");
    }

    return response;
  },
});
```

For React there is [`usePrompt`](./react.md). For React Native with Expo, give it the `fetch` that can read a stream:

```ts
import { createClient } from "@priemskiyyy/muse/client";
import type { ClientFetch } from "@priemskiyyy/muse/client";
import type { server } from "src/server";

// import { fetch } from "expo/fetch";
declare const fetch: ClientFetch;

export const muse = createClient<typeof server>({
  url: "https://app.example.com/muse",
  // Also the place for a token.
  fetch: (url, options) =>
    fetch(url, {
      ...options,
      headers: { ...options.headers, authorization: "Bearer ..." },
    }),
});
```

With the plain `fetch` of React Native it works, too. Then the answer comes at once and does not grow, and a line that dies in silence is only noticed when that `fetch` notices it.

## On a phone

The app has the client, and `new Muse` belongs on your server. There is the key of your provider, which nobody may find in an app. Hermes has no `crypto` either, which `Muse` needs for every question.

What happens to the line when the app goes to the background is up to the phone. Muse does not know about it, and says `unavailable` when the line is gone:

- An iPhone 12 Pro with iOS 18.3 closed it within half a second. The server stopped the model, and `unavailable` was on the screen when the app was back.
- A Galaxy A14 with Android 15 went on writing, and closed it after 6 seconds. Whoever was back before that missed nothing.

Nothing goes on where it broke, and whoever asks again pays again. So show a button for that. There is [an example with Expo](https://github.com/priemskiyyy/muse/tree/main/examples/expo), and [this is what was tried with it](./verification.md#two-phones).

## What a stranger hears

| `status`        | Code | What else is in it                                                     |
| --------------- | ---- | ---------------------------------------------------------------------- |
| `done`          | 200  | `data`                                                                 |
| `bad input`     | 400  | `issues`, because it is their own input                                |
| `too expensive` | 402  |                                                                        |
| `running`       | 409  | `again`, and `retry-after`. Only with [`for`](#an-answer-that-is-kept) |
| `refused`       | 422  |                                                                        |
| `invalid`       | 502  |                                                                        |
| `cut off`       | 502  |                                                                        |
| `unavailable`   | 503  | `again`, and `retry-after`                                             |
| `stopped`       |      | Only the client says it, after its own `stop()`                        |

No price, no name of a model, and not why an answer was wrong. All of that is in `muse.diagnostics` on your server.

A question has to say that it is JSON. A page of somebody else can send a form with the cookies of your user, and for JSON the browser asks your server first.

## A budget for each one

`budget` is asked before every question, and knows who asks. Whoever gives back dollars gives them to this one question. A `Budget` can hold for a user, a day or a team.

```ts
import { createBudget } from "@priemskiyyy/muse";
import { hono } from "@priemskiyyy/muse-hono";
import type { Context } from "hono";
import type { AppEnv } from "src/guards";
import { muse } from "src/muse";

const today = createBudget({ usd: 5 });

export const server = hono({
  muse,
  open: ["fact"],
  budget: ({ var: { user } }: Context<AppEnv>) => {
    if (user.plan === "free") {
      return today;
    }

    return { usd: 0.05 };
  },
});
```

## An answer that is kept

`for` gives the answer a name, and one name is [paid once](./paid-once.md). A person who presses three times pays for one. The types follow: only such a server can say `running`.

```ts
import { hono } from "@priemskiyyy/muse-hono";
import type { Context } from "hono";
import type { AppEnv } from "src/guards";
import { muse } from "src/muse";

export const server = hono({
  muse,
  open: ["fact"],
  // The user is in it, or somebody would get the answer of somebody else.
  for: ({ var: { user } }: Context<AppEnv>, { input }) =>
    `${user.id}:${input.topic}`,
});
```

Such an answer comes whole and does not grow.

## Another framework

`serve` is the same without Hono, for everything that knows `Request` and `Response`: Next.js, Remix, SvelteKit, Bun, Deno and Workers.

```ts
import { serve } from "@priemskiyyy/muse/server";
import { requireUser } from "src/session";
import { muse } from "src/muse";

export const server = serve({ muse, open: ["fact"] });

// Next.js: app/muse/[prompt]/route.ts
export const POST = async (
  request: Request,
  { params }: { params: Promise<{ prompt: string }> },
) => {
  const context = await requireUser(request);
  const { prompt } = await params;

  return server.respond(request, { prompt, context });
};
```

`context` is what `budget` and `for` get as their first argument.

## On the line

A stream is `text/event-stream`. Each event has only what is new, so a long answer is not sent again and again. When a page reads slowly it gets fewer and bigger pieces, and nothing waits in the memory of your server. Every 15 seconds without news there is a comment, because some proxies close a silent line. The client counts on it, and gives up after 45 seconds without a single byte. So whoever writes these events without Muse has to send the comment as well, and a proxy that collects the pieces for longer than that cuts the answer.

```ts
// src/muse.ts
import { z } from "zod";
import { Muse, prompt, say, untrusted } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";

const fact = prompt({
  input: z.object({ topic: z.string().min(1).max(100) }),
  output: z.object({ title: z.string(), text: z.string() }),
  models: ["writer"],
  maxTokens: 400,
  most: { usd: 0.02 },
  write: ({ topic }) => [say("One fact about"), untrusted(topic)],
});

export const muse = new Muse({
  models: { writer: createMockModel().model },
  prompts: { fact },
});
```

```ts
// src/guards.ts
import type { MiddlewareHandler } from "hono";

export type AppEnv = {
  Variables: { user: { id: string; plan: "free" | "pro" } };
};

/** Your session. */
export const requireUser: MiddlewareHandler<AppEnv> = async (context, next) => {
  if (context.req.header("authorization") === undefined) {
    return context.json({ status: "who are you" }, 401);
  }

  context.set("user", { id: "1", plan: "free" });

  return next();
};

/** Your limit, for instance `hono-rate-limiter`. */
export const limitRate: MiddlewareHandler = (_, next) => next();
```

```ts
// src/session.ts
/** Your session. */
export const requireUser = async (request: Request) => {
  const id = request.headers.get("authorization");

  if (id === null) {
    throw new Error("Who are you?");
  }

  return { id };
};
```
