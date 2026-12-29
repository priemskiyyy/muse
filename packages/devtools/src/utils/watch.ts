import type { WatchOptions } from "src/types/WatchOptions";
import { writeDiagnostics } from "src/utils/internal/writeDiagnostics";

/**
 * Shows the panel in your browser what a `Muse` on your server does. Give it a route that only you can open: it says the names of your models and what you pay.
 *
 * It never says a text of a question or an answer, because `diagnostics` has none.
 *
 * @example
 * ```ts
 * const devtools = watch({
 *   muse,
 *   allow: () => process.env.NODE_ENV === "development",
 * });
 *
 * app.get("/muse-devtools", ({ req }) => devtools(req.raw));
 * ```
 */
export const watch =
  ({ allow, muse }: WatchOptions) =>
  async (request: Request) => {
    if (!(await allow(request))) {
      // The same as where nothing is, so nobody learns that it is here.
      return new Response("Not found", { status: 404 });
    }

    return new Response(
      writeDiagnostics(muse, () => allow(request)),
      {
        headers: {
          "content-type": "text/event-stream",
          "cache-control": "no-store",
          // Nginx would keep the events until there are enough of them.
          "x-accel-buffering": "no",
        },
      },
    );
  };
