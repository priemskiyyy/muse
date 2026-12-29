import type { Client } from "src/types/Client";
import type { Prompts } from "src/types/Prompts";
import type { Server } from "src/types/Server";
import { createClient } from "src/utils/createClient";

/** A client that reaches a server without a network, through real requests and real responses. */
export const connect = <Open extends Prompts, Keeps extends boolean>(
  server: Server<Open, Keeps, unknown>,
): Client<Server<Open, Keeps, unknown>> =>
  createClient<Server<Open, Keeps, unknown>>({
    url: "https://app.test/muse/",
    fetch: (url, options) =>
      server.respond(new Request(url, options), {
        prompt: decodeURIComponent(url.split("/").at(-1) ?? ""),
      }),
  });
