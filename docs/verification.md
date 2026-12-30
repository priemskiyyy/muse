---
title: What was checked
description: "What each check of Muse proves, what it does not, and what nobody has tried yet."
---

# What was checked

**Two models that cost nothing have answered through Muse, and no other one yet.** Those cost money, so that needs somebody with a key. [One command](#a-real-model) does it. Everything else on this page was run, and `pnpm check` runs it again.

## The laws

1. `done` has always passed the schema and the `checks`.
2. What was spent and the worst price of the next attempt are never above `most`. The same is true for a budget, with twenty questions at once.
3. The cost has every attempt that was billed. What nobody knows is `null`, and never 0.
4. After a stop no model is asked, also when the question was still waiting for money.
5. One `for` is paid once for a kept answer, also when two ask at once.
6. No text of a question or an answer is in the diagnostics.

Two of the tests play random histories: up to twelve callers who come and leave whenever they want, models that fail in every way, and a budget that is nearly empty. Whatever they do, the laws hold.

## The SDKs

`testModel` is asked for the AI SDK with its own mock and with the real packages for Anthropic and OpenAI, and for TanStack AI with the real adapters for Anthropic, Gemini, Grok, OpenAI and OpenRouter. Only `fetch` is played there, with streams as the documentation of each provider shows them. For fourteen adapters a test reads the request itself: the limit has the name that this provider reads, and there is exactly one request, also when the provider is busy, broken or not there.

The adapter for OpenRouter has an `HTTPClient` in these tests, because without one [a stop can get lost](./models.md#a-stop-with-openrouter). On 29 December 2026 that was also tried by hand, for both of its APIs, with a real server that does not answer, on Node 22.18, 24.18 and 26.3.

Nobody has looked at the one for the Converse API of Bedrock like that, because it does not use `fetch`. Its name for the limit comes from its source.

`testEmbedder` is asked for the AI SDK with its own mock. No real vectors were ever made, so nobody knows here how alike two sentences are for a real model.

For Effect AI it is asked with the real packages for Anthropic, OpenAI, OpenRouter and everything that speaks like OpenAI, again with a `fetch` that is played. The one for Bedrock is only compiled.

OpenAI refuses some schemas before it asks a model. The converter in its own SDK throws for those, so it looks at every kind of schema that Muse sends, and three hundred random ones go there and back.

## A real model

```sh
OPENAI_API_KEY=... ANTHROPIC_API_KEY=... OPENROUTER_API_KEY=... pnpm test:real
```

One key is enough. This asks a small model of each provider through the AI SDK and through TanStack AI, and the large one of Anthropic once. With the key for OpenRouter it asks two models that cost nothing, and the `fetch` there throws before it sends the name of any other one. It wants a typed answer, one that grows, one that is stopped, one that is cut off, a tool, a picture, vectors, and a schema with everything that a provider may refuse. One budget of a dollar holds for all of it together. At the end it says what each question cost, so you can compare that with the bill.

**OpenRouter ran on 30 December 2026**, with `nvidia/nemotron-3.5-super-vl:free` and `particle-ai/particle-1:free`, through the AI SDK and through TanStack AI. Every question of the test went well with at least one of the two, but for the vectors:

- A typed answer, one that grows, one that is stopped, one that is cut off after 16 tokens, a schema with every kind of field, and a model that does not exist.
- **The tool was not called.** Both made the temperature up, and so did a third model without Muse in between. That is where [`mustLookUp`](./tools.md#when-a-model-must-look) comes from, and with it both call the tool.
- The picture was seen by Particle. Nvidia answered 503 at that time, and Muse said `too busy`.
- The model for vectors, `nvidia/nemotron-3.5-embed-8b:free`, answered nobody within 30 seconds, also not without Muse. So no real vectors yet.
- Models that cost nothing are busy a lot. Muse said `too busy` then, with `429`.

Effect AI asked the same two by hand on that day, for a typed answer and for one that is cut off. OpenAI and Anthropic have only run with a `fetch` that is played. `pnpm check` only compiles this test.

Look up the prices in `tests/real/src/createLines.fixture.ts` first. Behind a proxy, Node needs `NODE_USE_ENV_PROXY=1`, too.

## The databases

`testStore` has the laws of a store: of many who come at once one gets the lease, a lease that is over goes to the next one, and whoever lost it can neither write nor delete. They are asked on a real PostgreSQL 16 through postgres.js, pg, Drizzle, Kysely, PGlite and the client of Bun, and on D1 inside of the runtime of Cloudflare, on one machine. **Nobody has deployed `muse-d1` to Cloudflare yet.**

**Law 5 is asked with four processes** that share nothing but the database. They ask the same forty questions at the same moment, the model fails every third time, and at the end each good answer has one bill. A fifth process dies in the middle, and the next one gets its question when its time is over.

Purse is the real one, in memory. Its own tests ask it on PostgreSQL, and ours do not.

## The page

A real Chromium runs an app with React and `StrictMode`, which a server has written first, against Hono on a real port. The model behind it writes when the test says so. An answer grows, a stop stops the model, and so do leaving the screen, asking again and closing the tab. A line that breaks is `unavailable`, and what comes too late is not shown.

A test cuts the line after every single byte, also in the middle of a letter. Nothing is ever `done` that was not.

Law 7 is new here: Hono, the client and Effect give the same verdict as `muse.ask` to everything that `attack` does.

A line that is open and silent is played with a clock that the test moves. After three signs of life that did not come it is `unavailable`, and a slow one is not cut.

## Two phones

On 29 December 2026 [the example with Expo](https://github.com/priemskiyyy/muse/tree/main/examples/expo) ran on an iPhone 12 Pro with iOS 18.3 and on a Samsung Galaxy A14 with Android 15. Both were release builds with Hermes and `expo/fetch`, and the server beside the example played the model. A script pressed the buttons, and no person did. The build for the iPhone had another identifier, because of its signature.

| What was done                       | What both phones showed, if nothing else is said                                                                                                                                                                                                                                                   |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Asked                               | It grew in 101 steps from 0 to 476 characters, with less than half a second between two of them, and then it was `done`                                                                                                                                                                            |
| Stopped                             | `stopped` 5 ms after the tap. The server heard it in the same tenth of a second, and wrote no more                                                                                                                                                                                                 |
| Asked again while it wrote          | Back to 0, no word of the first story after that, and `done` with 476. The server had stopped the first one. The iPhone once waited 1.8 seconds between two steps                                                                                                                                  |
| Left the screen                     | The server stopped at once, and nothing was `writing` after the tap                                                                                                                                                                                                                                |
| 5 seconds in the background         | The Galaxy went on writing there and ended with 476. The iPhone had closed the line within half a second, and was `unavailable` when it was back                                                                                                                                                   |
| 40 seconds in the background        | `unavailable`. The Galaxy had closed the line after 6 seconds                                                                                                                                                                                                                                      |
| Ended the app while it wrote        | The server stopped. Opened again, the app was `idle`                                                                                                                                                                                                                                               |
| Wi-Fi off, only on the Galaxy       | `unavailable` after 0.3 seconds, also when the network was back. Asked again, it worked                                                                                                                                                                                                            |
| Ended the server while it wrote     | `unavailable` at once, the same without the server, and a new story when it was back                                                                                                                                                                                                               |
| Froze the server, so nothing closes | With 0.1.0 it was still `writing` after 95 seconds, and nothing would have ended that. With the client that gives up, it was `unavailable` 45.0 seconds after the last word. When the server went on, the timeout of the prompt was over and ended the old question. A new one was `done` with 476 |

An answer that was not whole was never `done`.

On 30 December 2026 both phones ran the example of 0.2.0 again, with a real model that costs nothing behind the server, `nvidia/nemotron-3.5-super-vl:free` through the AI SDK. The model called a tool first, and began to write about 5 seconds after the tap:

| What was done               | What was seen                                                                                                                                                                    |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Asked                       | On the iPhone it grew in 47 steps to 699 characters, on the Galaxy in 60 steps to 676, and then it was `done`                                                                    |
| Stopped while it wrote      | `stopped` within 5 ms after the tap. The request to the provider ended in the same tenth of a second                                                                             |
| Left the screen             | The request to the provider ended within 0.3 seconds                                                                                                                             |
| 5 seconds in the background | The Galaxy went on and ended with 793. The iPhone was `unavailable` when it was back, and the request to the provider had ended 1.2 seconds after the app went to the background |
| 40 seconds, only the iPhone | The same                                                                                                                                                                         |
| Ended the app, the iPhone   | The request to the provider ended. Opened again, the app was `idle`                                                                                                              |

Nobody has tried a phone that is locked, an iPad, another version of iOS or Android, or a change from Wi-Fi to mobile data.

## The command

Its tests type the commands, against models that are played. One of them starts the program itself in the folder of an app, and `pnpm test:package` does the same with the installed one: `ask`, `record`, `eval`, `attack` and `cost`.

A test of the question found that Ctrl-D at the question left the command waiting for ever.

`ask`, `record` and `eval --tape` ran by hand with the two models of [OpenRouter](#a-real-model). They cost nothing, so what the command says about money has only been checked with models that are played. It is what `muse` says, and that has its own laws.

## The panel

Its parts are asked in jsdom. A real Chromium shows it with React and `StrictMode` over a real line to Hono. Questions come while it is open, and one that was opened stays open. A line that breaks is found again. Whoever is not allowed sees no question, and no text of a question is ever in the page.

## Somebody who has never seen it

Two agents who knew nothing of Muse got the packages, the skill and five tasks in a small shop. They had to write a prompt with two models and a limit, and its tests. Then came twenty questions with one budget, a page with a stop button, and a job that paid twice. Both of them did all five. What they stumbled over is changed now.

That says something about the skill and the messages. It says nothing about an app that grows for a year.

## What each check proves

| Check                   | Command                | Proves                                                                                                       | Does not prove                          |
| ----------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| The laws, and the parts | `pnpm test:coverage`   | Everything above. Every line and every branch is reached                                                     | What a real provider does               |
| Mistakes on purpose     | `pnpm test:mutation`   | Each planted mistake makes a test fail, twice, and the test is green again without it                        | A mistake that nobody planted           |
| Types                   | `pnpm test:contracts`  | Each wrong use is refused, with the message on record                                                        | An older TypeScript                     |
| No `any`                | `pnpm test:any`        | None of the names, types and answers is `any`                                                                |                                         |
| A small world           | `pnpm lint:typescript` | The core compiles with almost nothing of the browser and of Node, so it runs in a Worker and in React Native | That somebody has run it on a phone     |
| Bun                     | `pnpm test:bun`        | The laws of a store over the client of Bun                                                                   | The rest of Muse on Bun                 |
| A page                  | `pnpm test:browser`    | Everything above about the page, in Chromium                                                                 | Safari, Firefox and a phone             |
| The packages, installed | `pnpm test:package`    | They install, compile on TypeScript 6 and 7, run, and are as small as they say                               | A bundler other than tsdown             |
| A real model            | `pnpm test:real`       | That two providers do what their documentation says                                                          | The other providers                     |
| This documentation      | `pnpm verify:snippets` | Every sample compiles, and each answer behind a line is what the line gives                                  | That the sentences around them are true |

The suites for your own store, budget, model and embedder are asked for ours, too, and for others with the usual mistakes. They have to find every one of those.
