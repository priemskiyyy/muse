import type { D1 } from "@priemskiyyy/d1";
import { createServers } from "src/testing/createServers.fixture";

/** The app as it stands on Cloudflare. */
export const worker = {
  fetch: async (request: Request, { DB }: { DB: D1 }) => {
    const [, way, prompt = ""] = new URL(request.url).pathname.split("/");
    const { fresh, kept } = createServers(DB);

    if (way === "fresh") {
      return fresh.respond(request, { prompt, context: null });
    }

    const id = request.headers.get("authorization") ?? "nobody";

    return kept.respond(request, { prompt, context: { id } });
  },
};
