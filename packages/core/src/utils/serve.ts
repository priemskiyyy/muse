import type { AnyMuse } from "src/types/internal/AnyMuse";
import type { Budget } from "src/types/Budget";
import type { Models } from "src/types/Models";
import type { PromptModels } from "src/types/PromptModels";
import type { Prompts } from "src/types/Prompts";
import type { ServeOptions } from "src/types/ServeOptions";
import type { Server } from "src/types/Server";
import { createBudget } from "src/utils/createBudget";
import { getOwn } from "src/utils/internal/getOwn";
import { readGiven } from "src/utils/internal/readGiven";
import { respondWith } from "src/utils/internal/respondWith";
import { toPublic } from "src/utils/internal/toPublic";
import { writeEvents } from "src/utils/internal/writeEvents";

type Question = { prompt: string; input: unknown };

type Choose<Result> = (context: unknown, question: Question) => Result;

const EVENTS = {
  "content-type": "text/event-stream",
  // A proxy that packs or collects the pieces would make one of them.
  "cache-control": "no-store, no-transform",
  "x-accel-buffering": "no",
};

/**
 * Lets strangers ask some of your prompts, with any framework that knows `Request` and `Response`. For Hono there is `@priemskiyyy/muse-hono`.
 *
 * It does not ask who the stranger is and how often they may come. **Your app has to do that before**, because an open prompt without it is a free model for everybody.
 *
 * @example
 * ```ts
 * const server = serve({ muse, open: ["fact"] });
 *
 * // Next.js: app/muse/[prompt]/route.ts
 * export const POST = async (request: Request, { params }: Params) => {
 *   await requireUser(request);
 *
 *   return server.respond(request, await params);
 * };
 * ```
 */
export function serve<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
  const Open extends keyof Asked & string,
  Context = unknown,
>(
  options: ServeOptions<All, Asked, Open, Context> & { for?: undefined },
): Server<Pick<Asked, Open>, false, Context>;

export function serve<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
  const Open extends keyof Asked & string,
  Context = unknown,
>(
  options: ServeOptions<All, Asked, Open, Context>,
): Server<Pick<Asked, Open>, true, Context>;

export function serve({
  budget: chooseBudget,
  for: choosePurpose,
  muse,
  open,
}: {
  muse: AnyMuse;
  open: string[];
  budget?: Choose<Budget | { usd: number } | Promise<Budget | { usd: number }>>;
  for?: Choose<string>;
}): Server<Prompts, boolean, unknown> {
  const prompts = Object.fromEntries(
    open.map((name) => [name, getOwn(muse.prompts, name)]),
  );

  const choose = async (context: unknown, question: Question) => {
    const budget = await chooseBudget?.(context, question);

    if (budget === undefined) {
      return muse;
    }

    return muse.budget("usd" in budget ? createBudget(budget) : budget);
  };

  const respond = async (
    request: Request,
    { context, prompt }: { prompt: string; context?: unknown },
  ) => {
    if (!open.includes(prompt) || request.method !== "POST") {
      return Response.json({ status: "not found" }, { status: 404 });
    }

    const { given, issues } = await readGiven(request, getOwn(prompts, prompt));

    if (issues !== undefined) {
      return respondWith({ status: "bad input", issues });
    }

    const question = { prompt, input: given };
    const { ask, stream } = await choose(context, question);
    const purpose = choosePurpose?.(context, question);
    const { signal } = request;

    if (purpose !== undefined) {
      const answer = await getOwn(ask, prompt)(given, { signal, for: purpose });

      return respondWith(toPublic(answer));
    }

    if (request.headers.get("accept")?.includes("text/event-stream")) {
      const run = getOwn(stream, prompt)(given, { signal });

      return new Response(writeEvents(run), { headers: EVENTS });
    }

    return respondWith(toPublic(await getOwn(ask, prompt)(given, { signal })));
  };

  return {
    prompts,
    keeps: choosePurpose !== undefined,
    respond,
  };
}
