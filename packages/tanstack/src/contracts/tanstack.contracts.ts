import { HTTPClient } from "@openrouter/sdk";
import type { Model } from "@priemskiyyy/muse";
import { openaiText } from "@tanstack/ai-openai";
import { openRouterText } from "@tanstack/ai-openrouter";
import type { AnyTextAdapter } from "@tanstack/ai";
import { tanstack } from "src/index";

declare const adapter: AnyTextAdapter;

const price = { in: 0.25, out: 2 };

export const writer: Model = tanstack({
  adapter: openaiText("gpt-5-mini"),
  price,
});
export const backup: Model = tanstack({
  adapter: openRouterText("openai/gpt-5.2", { httpClient: new HTTPClient() }),
  price: null,
});
export const house: Model = tanstack({
  adapter,
  price,
  limit: (tokens) => ({ max_tokens: tokens }),
});

// @ts-expect-error Whoever does not know the price says so with `null`.
tanstack({ adapter });

// @ts-expect-error A limit is made from the tokens, and is no number.
tanstack({ adapter, price, limit: 400 });

// @ts-expect-error An option belongs to the adapter, and not to Muse.
tanstack({ adapter, price, temperature: 0.2 });
