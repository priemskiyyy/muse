// A server with Hono, one with nothing but `Request`, and the client of a page, without a port in between.
import assert from "node:assert/strict";
import { Muse, prompt, untrusted } from "@priemskiyyy/muse";
import { createClient } from "@priemskiyyy/muse/client";
import { createMockClient, createMockModel } from "@priemskiyyy/muse/mock";
import { serve } from "@priemskiyyy/muse/server";
import { createPublicAnswers } from "@priemskiyyy/muse/testing";
import { watch } from "@priemskiyyy/muse-devtools/server";
import { hono } from "@priemskiyyy/muse-hono";
import { Hono } from "hono";
import { z } from "zod";

const writer = createMockModel();

const muse = new Muse({
  models: { writer: writer.model },
  prompts: {
    fact: prompt({
      input: z.object({ topic: z.string().min(1) }),
      output: z.object({ title: z.string() }),
      models: ["writer"],
      maxTokens: 100,
      write: ({ topic }) => [untrusted(topic)],
    }),
  },
});

export const server = hono({ muse, open: ["fact"] });

const app = new Hono()
  .use("/muse/*", async (context, next) => {
    if (context.req.header("authorization") !== "me") {
      return context.text("Who are you?", 401);
    }

    return next();
  })
  .route("/muse", server.routes);

export const page = createClient<typeof server>({
  url: "http://localhost/muse",
  fetch: async (url, options) =>
    app.request(url, {
      ...options,
      headers: { ...options.headers, authorization: "me" },
    }),
});

writer.say({ title: "Moon" });

const answer = await page.ask.fact({ topic: "space" });

assert.deepEqual(answer, { status: "done", data: { title: "Moon" } });

writer.say({ title: "Moon" });

const run = page.stream.fact({ topic: "space" });

assert.deepEqual(await run.answer, answer);

const plain = serve({ muse, open: ["fact"], for: () => "1" });

writer.fail("too busy");

const response = await plain.respond(
  new Request("http://localhost/muse/fact", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: '{"topic":"space"}',
  }),
  { prompt: "fact" },
);

assert.equal(response.status, 503);

const mock = createMockClient<typeof plain>();

for (const planned of Object.values(
  createPublicAnswers({ title: "Moon" }, { keeps: true }),
)) {
  const asked = mock.muse.ask.fact({ topic: "space" });

  mock.answer("fact", planned);
  assert.deepEqual(await asked, planned);
}

// Behind this the panel has nothing that a customer may not see: no text, but prices and models.
const devtools = watch({
  muse,
  allow: ({ headers }) => headers.has("x-team"),
});

const line = "http://localhost/muse-devtools";

assert.equal((await devtools(new Request(line))).status, 404);

const events = await devtools(
  new Request(line, { headers: { "x-team": "yes" } }),
);

const reader = events.body?.getReader();
const heard = new TextDecoder().decode((await reader?.read())?.value);

assert.match(heard, /^data: \[\{"at":\d+,"prompt":"fact","status":"done"/);
assert.doesNotMatch(heard, /space|Moon/);
await reader?.cancel();
