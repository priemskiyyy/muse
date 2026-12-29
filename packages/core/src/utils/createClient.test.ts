import { createWorld } from "src/laws/createWorld.fixture";
import { MOON } from "src/laws/MOON.fixture";
import type { ClientFetch } from "src/types/ClientFetch";
import type { Served } from "src/types/Served";
import { createClient } from "src/utils/createClient";
import { serve } from "src/utils/serve";
import { expect, test, vi } from "vitest";

type Fact = Served<
  Pick<ReturnType<typeof createWorld>["muse"]["prompts"], "fact">,
  false
>;

const TOPIC = { topic: "space" };
const EVENTS = { "content-type": "text/event-stream" };

const connect = (fetch: ClientFetch) =>
  createClient<Fact>({ url: "/muse", fetch });

/** Everything that a server writes for a good answer, as it goes over the line. */
const record = async () => {
  const { muse, writer } = createWorld();

  // Three bytes for one letter, so that a cut goes through the middle of it.
  writer.say({ ...MOON, text: "\u2026 it drifts" });

  const response = await serve({ muse, open: ["fact"] }).respond(
    new Request("https://app.test/muse/fact", {
      method: "POST",
      headers: {
        accept: "text/event-stream",
        "content-type": "application/json",
      },
      body: JSON.stringify(TOPIC),
    }),
    { prompt: "fact" },
  );

  return new Uint8Array(await response.arrayBuffer());
};

test("a line that breaks, after whichever byte, is unavailable and never done", async () => {
  const whole = await record();

  for (let length = 0; length <= whole.length; length += 1) {
    const { stream } = connect(async () => {
      const body = new ReadableStream<Uint8Array>({
        start: (controller) => {
          for (const byte of whole.slice(0, length)) {
            controller.enqueue(new Uint8Array([byte]));
          }

          controller.close();
        },
      });

      return new Response(body, { headers: EVENTS });
    });

    expect(await stream.fact(TOPIC).answer).toEqual(
      length === whole.length
        ? { status: "done", data: { ...MOON, text: "\u2026 it drifts" } }
        : { status: "unavailable", again: { in: "3s" } },
    );
  }
});

test("the place of the routes may end with a slash", async () => {
  const urls: string[] = [];

  const { ask } = createClient<Fact>({
    url: "https://app.test/muse/",
    fetch: async (url) => {
      urls.push(url);

      return Response.json({ status: "refused" });
    },
  });

  expect(await ask.fact(TOPIC)).toEqual({ status: "refused" });
  expect(urls).toEqual(["https://app.test/muse/fact"]);
});

test("a line that breaks with an error is unavailable, too", async () => {
  const { stream } = connect(async () => {
    const body = new ReadableStream<Uint8Array>({
      start: (controller) => controller.error(new TypeError("terminated")),
    });

    return new Response(body, { headers: EVENTS });
  });

  expect(await stream.fact(TOPIC).answer).toEqual({
    status: "unavailable",
    again: { in: "3s" },
  });
});

test("nobody there is unavailable, and nothing rejects", async () => {
  const { ask, stream } = connect(async () => {
    throw new TypeError("Failed to fetch");
  });

  const lost = { status: "unavailable", again: { in: "3s" } };

  expect(await ask.fact(TOPIC)).toEqual(lost);
  expect(await stream.fact(TOPIC).answer).toEqual(lost);
});

test("a no from somebody in front of the route has its status, and is asked again when that one says so", async () => {
  const { ask } = connect(
    async () =>
      new Response("<h1>Slow down</h1>", {
        status: 429,
        headers: { "retry-after": "7" },
      }),
  );

  expect(await ask.fact(TOPIC)).toEqual({
    status: "unavailable",
    again: { in: "7s" },
    code: "429",
  });
});

test.each([
  ["a page", "<html></html>"],
  ["an answer that only a newer server knows", '{"status":"postponed"}'],
  ["something else", "[]"],
  ["a route of the app with a word of ours", '{"status":"unavailable"}'],
  ["one that says when in its own way", '{"status":"running","again":5}'],
  ["one with a single issue", '{"status":"bad input","issues":"No topic"}'],
  ["one with other issues", '{"status":"bad input","issues":[{"at":"a"}]}'],
])("%s is no answer", async (_, body) => {
  const { ask } = connect(async () => new Response(body));

  expect(await ask.fact(TOPIC)).toEqual({
    status: "unavailable",
    again: { in: "3s" },
    code: "200",
  });
});

test("whatever says nothing about itself is no answer", async () => {
  const { stream } = connect(async () => new Response(null, { status: 502 }));

  expect(await stream.fact(TOPIC).answer).toMatchObject({ code: "502" });
});

test("what still comes after a stop is not heard", async () => {
  const controllers: ReadableStreamDefaultController<Uint8Array>[] = [];

  // A `fetch` that does not listen to its signal.
  const { stream } = connect(async () => {
    const body = new ReadableStream<Uint8Array>({
      start: (controller) => {
        controllers.push(controller);
      },
    });

    return new Response(body, { headers: EVENTS });
  });

  const run = stream.fact(TOPIC);

  await expect.poll(() => controllers).toHaveLength(1);
  run.stop();
  controllers[0]?.enqueue(await record());
  // Somebody has read it.
  await expect.poll(() => controllers[0]?.desiredSize).toBe(1);

  expect(run.get()).toEqual({ status: "stopped" });
});

test("an event that only a newer server knows is passed over", async () => {
  const text = [
    ": still here",
    'data: {"status":"thinking","about":"space"}',
    'data: {"status":"writing","isRestarted":false,"keep":0,"add":"{\\"title\\":\\"Mo\\"}"}',
    `data: ${JSON.stringify({ status: "done", data: MOON })}`,
    "",
  ].join("\n\n");

  const { stream } = connect(
    async () => new Response(text, { headers: EVENTS }),
  );

  const run = stream.fact(TOPIC);
  const seen: unknown[] = [];

  run.subscribe(() => seen.push(run.get()));

  expect(await run.answer).toEqual({ status: "done", data: MOON });
  expect(seen).toHaveLength(2);
  expect(seen[0]).toMatchObject({ partial: { title: "Mo" } });
});

test("a fetch without a body in pieces gives the answer at the end", async () => {
  const text = new TextDecoder().decode(await record());

  const { stream } = connect(async () => ({
    status: 200,
    headers: new Headers(EVENTS),
    text: async () => text,
  }));

  expect(await stream.fact(TOPIC).answer).toMatchObject({ status: "done" });
});

test("a fetch without a body in pieces does not take half an answer either", async () => {
  const text = new TextDecoder().decode(await record());

  const { stream } = connect(async () => ({
    status: 200,
    headers: new Headers(EVENTS),
    text: async () => text.slice(0, -1),
  }));

  expect(await stream.fact(TOPIC).answer).toMatchObject({
    status: "unavailable",
  });
});

test("what goes over the line is a question and nothing else", async () => {
  const fetch = vi.fn<ClientFetch>(async () => Response.json({}));

  await connect(fetch).ask.fact(TOPIC);

  const signal: unknown = expect.any(AbortSignal);

  expect(fetch).toHaveBeenCalledWith("/muse/fact", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
    },
    body: '{"topic":"space"}',
    signal,
  });
});

test("a `fetch` that is replaced later is asked", async () => {
  const muse = createClient<Fact>({ url: "/muse" });

  vi.stubGlobal("fetch", async () =>
    Response.json({ status: "done", data: MOON }),
  );

  const { status } = await muse.ask.fact(TOPIC);

  vi.unstubAllGlobals();

  expect(status).toBe("done");
});

test("whoever awaits or prints a part of a client asks nothing", async () => {
  const fetch = vi.fn<ClientFetch>();
  const { ask, stream } = connect(fetch);

  expect(await Promise.all([ask, stream])).toEqual([ask, stream]);
  expect(JSON.stringify([ask, stream])).toBe("[{},{}]");
  expect(fetch).not.toHaveBeenCalled();
});

test("whoever looks at a client asks nothing, and finds the same thing twice", () => {
  const fetch = vi.fn<ClientFetch>();
  const { ask } = connect(fetch);

  expect(ask.fact).toBe(ask.fact);

  expect(Reflect.get(ask, Symbol.toStringTag)).toBeUndefined();
  expect(fetch).not.toHaveBeenCalled();
});

test("whoever has stopped before the question asks nobody", async () => {
  const fetch = vi.fn<ClientFetch>();
  const { ask, stream } = connect(fetch);
  const controller = new AbortController();
  const { signal } = controller;

  controller.abort();

  expect(await ask.fact(TOPIC, { signal })).toEqual({ status: "stopped" });
  expect(await stream.fact(TOPIC, { signal }).answer).toEqual({
    status: "stopped",
  });
  expect(fetch).not.toHaveBeenCalled();
});

test("a signal that comes later stops the question on its way", async () => {
  const signals: (AbortSignal | undefined)[] = [];

  const { ask } = connect((_, { signal }) => {
    signals.push(signal);

    return new Promise(() => {});
  });

  const controller = new AbortController();
  const answer = ask.fact(TOPIC, { signal: controller.signal });

  controller.abort();

  expect(await answer).toEqual({ status: "stopped" });
  expect(signals).toEqual([expect.objectContaining({ aborted: true })]);
});

test("a signal that lives as long as the page does not collect every question", async () => {
  const { ask, stream } = connect(async () =>
    Response.json({ status: "refused" }),
  );

  const { signal } = new AbortController();
  const came = vi.spyOn(signal, "addEventListener");
  const left = vi.spyOn(signal, "removeEventListener");

  await ask.fact(TOPIC, { signal });
  await stream.fact(TOPIC, { signal }).answer;

  const listeners = came.mock.calls.map(([, listener]) => listener);

  expect(listeners).toHaveLength(2);
  expect(left.mock.calls.map(([, listener]) => listener)).toEqual(listeners);
});

test.each([
  { code: 200, body: { status: "done" } },
  { code: 401, body: { status: "stopped" } },
  { code: 403, body: { status: "refused" } },
])("your own $code with $body is no answer of Muse", async ({ body, code }) => {
  const { ask } = connect(async () => Response.json(body, { status: code }));

  expect(await ask.fact(TOPIC)).toEqual({
    status: "unavailable",
    again: { in: "3s" },
    code: `${code}`,
  });
});
