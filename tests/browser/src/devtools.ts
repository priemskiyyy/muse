import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { watch } from "@priemskiyyy/muse-devtools/server";
import { Hono } from "hono";
import type { Context } from "hono";
import { z } from "zod";

/** The one that nobody may see. */
const CLOSED = "closed";

const createRoom = (name: string) => {
  const [writer, backup] = [createMockModel(), createMockModel()];

  const muse = new Muse({
    models: { writer: writer.model, backup: backup.model },
    prompts: {
      fact: prompt({
        input: z.object({ topic: z.string() }),
        output: z.object({ title: z.string() }),
        models: ["writer", "backup"],
        maxTokens: 100,
        write: ({ topic }) => `One fact about ${topic}`,
      }),
    },
  });

  const lines = new Set<AbortController>();
  const devtools = watch({ muse, allow: () => name !== CLOSED });

  return { muse, writer, backup, lines, devtools };
};

const rooms = new Map<string, ReturnType<typeof createRoom>>();

/** Every test has a Muse of its own. */
const enter = (context: Context) => {
  const name = context.req.param("room") ?? "";
  const room = rooms.get(name) ?? createRoom(name);

  rooms.set(name, room);

  return room;
};

export const devtools = new Hono()
  .get("/:room", async (context) => {
    const { devtools: respond, lines } = enter(context);
    const response = await respond(context.req.raw);
    const { body, headers } = response;

    if (!response.ok) {
      return response;
    }

    const cut = new AbortController();

    lines.add(cut);

    // As a server that is started again: everything that is open breaks.
    const through = new TransformStream<Uint8Array, Uint8Array>();

    body
      ?.pipeTo(through.writable, { signal: cut.signal })
      .catch((error: unknown) => {
        // The test has cut it, or the page has gone.
        process.stdout.write(`the line is over: ${String(error)}\n`);
      });

    return new Response(through.readable, { headers });
  })
  .post("/:room/cut", (context) => {
    for (const line of enter(context).lines) {
      line.abort();
    }

    return context.json({});
  })
  .post("/:room/good", async (context) => {
    const { muse, writer } = enter(context);

    writer.say({ title: "A secret title" });
    await muse.ask.fact({ topic: "a secret topic" });

    return context.json({});
  })
  .post("/:room/busy", async (context) => {
    const { backup, muse, writer } = enter(context);

    writer.fail("too busy");
    backup.say({ title: "A secret title" });
    await muse.ask.fact({ topic: "a secret topic" });

    return context.json({});
  })
  .post("/:room/wrong", async (context) => {
    const { backup, muse, writer } = enter(context);

    writer.say({ wrong: 1 });
    backup.say({ wrong: 1 });
    await muse.ask.fact({ topic: "a secret topic" });

    return context.json({});
  });
