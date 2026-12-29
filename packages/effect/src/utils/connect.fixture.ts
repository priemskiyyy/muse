import type { Price } from "@priemskiyyy/muse";
import { Effect, Layer } from "effect";
import { LanguageModel } from "effect/ai";
import { FetchHttpClient } from "effect/http";
import type { ModelOptions } from "src/types/ModelOptions";
import { model } from "src/utils/model";
import { PROVIDERS } from "src/utils/PROVIDERS.fixture";

type Request = { body: string; signal: AbortSignal | undefined };

const PRICE: Price = { in: 1, out: 4 };

/** A model of Effect AI, over a provider that answers what the test wants, and what it was asked. */
export const connect = (
  name: keyof typeof PROVIDERS,
  answer: (request: Request) => Response | Promise<Response>,
  options: Partial<ModelOptions> = {},
) => {
  const requests: Request[] = [];
  const { layer, limit } = PROVIDERS[name];

  const fetch = async (_: unknown, init: RequestInit | undefined) => {
    const request = {
      body: await new Response(init?.body ?? "").text(),
      signal: init?.signal ?? undefined,
    };

    requests.push(request);

    return answer(request);
  };

  const line = FetchHttpClient.layer.pipe(
    Layer.provide(Layer.succeed(FetchHttpClient.Fetch, fetch)),
  );

  const service = Effect.runSync(
    LanguageModel.LanguageModel.pipe(
      Effect.provide(layer.pipe(Layer.provide(line))),
    ),
  );

  return {
    requests,
    model: model(service, { price: PRICE, limit, ...options }),
  };
};
