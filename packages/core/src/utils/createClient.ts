import type { Client } from "src/types/Client";
import type { ClientFetch } from "src/types/ClientFetch";
import type { ClientOptions } from "src/types/ClientOptions";
import type { Served } from "src/types/Served";
import { openDoors } from "src/utils/internal/openDoors";
import { readEvents } from "src/utils/internal/readEvents";
import { readResponse } from "src/utils/internal/readResponse";
import { startClientRun } from "src/utils/internal/startClientRun";

// Looked up for every question, so that a mock that comes later is heard, too.
const fetchPlain: ClientFetch = (url, options) => fetch(url, options);

/**
 * Asks the open prompts of your server from a browser or from a phone. It takes only the type of the server.
 *
 * @example
 * ```ts
 * import type { server } from "./server";
 *
 * const muse = createClient<typeof server>({ url: "/muse" });
 *
 * const answer = await muse.ask.fact({ topic: "space" });
 * const run = muse.stream.fact({ topic: "space" });
 * ```
 */
export function createClient<Server extends Served = never>(
  // Without its type, nobody would know which prompts there are.
  options: [Server] extends [never]
    ? "Say which server it is: createClient<typeof server>({ url })"
    : ClientOptions,
): Client<Server>;

export function createClient({
  fetch: ask = fetchPlain,
  url,
}: ClientOptions): object {
  const base = url.replace(/\/$/, "");

  const send = (
    prompt: string,
    {
      accept,
      input,
      signal,
    }: { accept: string; input: unknown; signal: AbortSignal },
  ) =>
    ask(`${base}/${encodeURIComponent(prompt)}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept },
      body: JSON.stringify(input),
      signal,
    });

  const start = (
    { accept }: { accept: string },
    prompt: string,
    input: unknown,
    signal: AbortSignal | undefined,
  ) =>
    startClientRun({
      signal,
      receive: async ({ hear, show, signal: stopped }) => {
        const response = await send(prompt, { accept, input, signal: stopped });
        const type = response.headers.get("content-type") ?? "";

        // A server that keeps its answers has no stream, and an input that is wrong needs none.
        if (type.includes("text/event-stream")) {
          return readEvents(response, { show, hear });
        }

        return readResponse(response);
      },
    });

  return {
    ask: openDoors(
      (prompt, input, { signal } = {}) =>
        start({ accept: "application/json" }, prompt, input, signal).answer,
    ),
    stream: openDoors((prompt, input, { signal } = {}) =>
      start({ accept: "text/event-stream" }, prompt, input, signal),
    ),
  };
}
