# Changelog

## @priemskiyyy/muse 0.3.1 - 2026-12-31

- With `for`, an input of another JavaScript realm is compared like any other. A test in Jest runs in a realm of its own, so what `await response.json()` and `structuredClone()` give there comes from another one. Such an input was a `MuseError` with "bad input", as an object of a class is. A finished app is hardly affected, because it has one realm.

## @priemskiyyy/muse-ai 0.3.1 - 2026-12-31

No code changed. All packages have one version.

## @priemskiyyy/muse-tanstack 0.3.1 - 2026-12-31

No code changed. All packages have one version.

## @priemskiyyy/muse-hono 0.3.1 - 2026-12-31

No code changed. All packages have one version.

## @priemskiyyy/muse-react 0.3.1 - 2026-12-31

No code changed. All packages have one version.

## @priemskiyyy/muse-effect 0.3.1 - 2026-12-31

No code changed. All packages have one version.

## @priemskiyyy/muse-cli 0.3.1 - 2026-12-31

No code changed. All packages have one version.

## @priemskiyyy/muse-devtools 0.3.1 - 2026-12-31

No code changed. All packages have one version.

## @priemskiyyy/muse-postgres 0.3.1 - 2026-12-31

No code changed. All packages have one version.

## @priemskiyyy/muse-d1 0.3.1 - 2026-12-31

No code changed. All packages have one version.

## @priemskiyyy/muse-purse 0.3.1 - 2026-12-31

No code changed. All packages have one version.

## @priemskiyyy/muse 0.3.0 - 2026-12-30

- `mustLookUp: true` in a prompt with tools: an answer counts only when a tool has run before. Everything else is `invalid`, whoever watches sees nothing of it, and the next model is asked. Three of three models on OpenRouter made an answer up in place of calling the tool, because they got a schema at the same time. [When a model must look](https://github.com/priemskiyyy/muse/blob/main/docs/tools.md#when-a-model-must-look).
- **Breaking for an adapter of your own with tools:** `look` in `question.tools` takes the place of `isOpen`. It is `"may"` where that was `true`, `"done"` where it was `false`, and `"must"` when the model has to call something. Leave the schema out then.
- **Breaking for tapes with tools:** record these questions again, because their fingerprint has `look` in it. All other lines of a tape stay as they are.

## @priemskiyyy/muse-ai 0.3.0 - 2026-12-30

- `mustLookUp`: a model that has to look something up gets `required` as its tool choice, and no schema until it has done that.
- Two real models have answered through it, by OpenRouter.

## @priemskiyyy/muse-tanstack 0.3.0 - 2026-12-30

- `mustLookUp`: a model that has to look something up gets `required` as its tool choice, and no schema until it has done that.
- Two real models have answered through it, by OpenRouter.

## @priemskiyyy/muse-hono 0.3.0 - 2026-12-30

No code changed. It asks for Muse 0.3.

## @priemskiyyy/muse-react 0.3.0 - 2026-12-30

No code changed. It asks for Muse 0.3.

## @priemskiyyy/muse-effect 0.3.0 - 2026-12-30

No code changed. It asks for Muse 0.3.

## @priemskiyyy/muse-cli 0.3.0 - 2026-12-30

No code changed. It asks for Muse 0.3.

## @priemskiyyy/muse-devtools 0.3.0 - 2026-12-30

No code changed. It asks for Muse 0.3.

## @priemskiyyy/muse-postgres 0.3.0 - 2026-12-30

No code changed. It asks for Muse 0.3.

## @priemskiyyy/muse-d1 0.3.0 - 2026-12-30

No code changed. It asks for Muse 0.3.

## @priemskiyyy/muse-purse 0.3.0 - 2026-12-30

No code changed. It asks for Muse 0.3.

## @priemskiyyy/muse 0.2.0 - 2026-12-30

- **Breaking for a `Costs` of your own:** `day` of a `CostLine` is a `Day`, such as `"2026-12-28"`, and no longer any text. So check what your database gave before you hand out a line. `muse-postgres` and `muse-d1` do that now.
- `Day` and `Duration` come from `@priemskiyyy/muse` and are the ones of [Noon](https://github.com/priemskiyyy/noon). It is inside of the package, so you install nothing.
- A list with one duration in it, such as `timeout: ["2s"]`, is refused now. The types never took it, but JavaScript without them did, and it was read as `"2s"`.
- Fixed: a stream whose line died without closing stayed `writing` for ever, such as after a change of the network or with a server that hangs. The client gives up 45 seconds after the last sign of life now. The answer is `unavailable`, and the request ends. Every server of Muse sends such a sign every 15 seconds, also one with 0.1.0, so a slow answer is not cut. Only a proxy that collects the answer, although Muse asks it not to with `x-accel-buffering: no`, holds these signs back. Behind such a one every stream of more than 45 seconds is given up now, and 0.1.0 waited for it. [What else is not covered](https://github.com/priemskiyyy/muse/blob/main/docs/web.md#the-client).

## @priemskiyyy/muse-devtools 0.2.0 - 2026-12-30

- Fixed: the panel said `connected` for as long as such a line was open. It opens a new one after 45 seconds without a sign of life now. The panel and `watch` belong together there, so update both.

## @priemskiyyy/muse-tanstack 0.2.0 - 2026-12-30

- Fixed: with OpenRouter, a stop that comes before the answer begins reaches the request also when Node has tidied up its memory in between. The adapter needs [an `HTTPClient`](https://github.com/priemskiyyy/muse/blob/main/docs/models.md#a-stop-with-openrouter) for that. Without one, the request still stays open until the answer begins.

## @priemskiyyy/muse-d1 0.2.0 - 2026-12-30

The first version: `d1({ db })`, for `env.DB` of a Worker. It needs nothing beside Muse. Its tests run in `workerd`, the runtime of Cloudflare, and it has not been deployed yet.

## @priemskiyyy/muse-postgres 0.2.0 - 2026-12-30

- A `day` that is none is an error where the costs are read, and says what the database gave.

## @priemskiyyy/muse-ai 0.2.0 - 2026-12-30

No code changed. It asks for Muse 0.2.

## @priemskiyyy/muse-hono 0.2.0 - 2026-12-30

No code changed. It asks for Muse 0.2.

## @priemskiyyy/muse-react 0.2.0 - 2026-12-30

No code changed. It asks for Muse 0.2.

## @priemskiyyy/muse-effect 0.2.0 - 2026-12-30

No code changed. It asks for Muse 0.2.

## @priemskiyyy/muse-cli 0.2.0 - 2026-12-30

No code changed. It asks for Muse 0.2.

## @priemskiyyy/muse-purse 0.2.0 - 2026-12-30

No code changed. It asks for Muse 0.2.

## @priemskiyyy/muse 0.1.0 - 2026-12-29

The first version.

- `prompt` and `Muse`: `ask`, `stream`, `embed`, `quote`, `budget`, `costs` and `diagnostics`. A `Muse` can have a budget of its own, for everything it asks.
- `findRepeats`, for texts that say the same.
- `tool`, for what a model may look up before it answers, with every step in the worst price.
- `say`, `image` and `untrusted` for the parts of a question.
- `createBudget`, and `priceTokens`, `toUnavailable` and `toTaken` for adapters.
- `/mock`: `createMockModel`, `createMockEmbedder`, `createMemoryStore`, `createMemoryCosts` and `createMockClient`.
- `/server`: `serve`, for every framework that knows `Request` and `Response`.
- `/client`: `createClient`, for a page and for React Native.
- `/testing`: `createPublicAnswers`, `createTestMuse`, `createAnswers`, `attack`, `stress`, `testModel`, `testEmbedder`, `testStore`, `testCosts` and `testBudget`.
- `createTape`, `evaluate`, `compareEvaluations` and `guessLanguage`, also in `/testing`, for real answers.
- A skill for coding agents, `ask-a-model`, inside the package.

## @priemskiyyy/muse-ai 0.1.0 - 2026-12-29

The first version: `ai({ model, price })` and `aiEmbedder({ model, price })`, for the AI SDK 7.

## @priemskiyyy/muse-tanstack 0.1.0 - 2026-12-29

The first version: `tanstack({ adapter, price, limit })`, for TanStack AI 1.16.

## @priemskiyyy/muse-hono 0.1.0 - 2026-12-29

The first version: `hono({ muse, open, budget, for })`, for Hono 5.

## @priemskiyyy/muse-react 0.1.0 - 2026-12-29

The first version: `MuseProvider`, `usePrompt` and `useMuse`, for React 19.

## @priemskiyyy/muse-effect 0.1.0 - 2026-12-29

The first version: `effect(muse)` and `model(languageModel, { price, limit })`, for Effect 4.2.

## @priemskiyyy/muse-postgres 0.1.0 - 2026-12-29

The first version: `postgres({ sql })` for postgres.js and Bun, `/pg`, `/drizzle`, `/kysely`, `/pglite`, and a `driver` for everything else.

## @priemskiyyy/muse-cli 0.1.0 - 2026-12-29

The first version: the command `muse` with `ask`, `record`, `eval`, `attack`, `stress` and `cost`, and `config()` for its `muse.config.ts`.

## @priemskiyyy/muse-devtools 0.1.0 - 2026-12-29

The first version: `MuseDevtools`, also for React in `/react`, and `watch({ muse, allow })` in `/server`.

## @priemskiyyy/muse-purse 0.1.0 - 2026-12-29

The first version: `purse({ own, customer, price })` and `usd(dollars)`, for Purse 0.1.
