import { AmazonBedrockLanguageModel } from "@effect/ai-amazon-bedrock";
import { AnthropicLanguageModel } from "@effect/ai-anthropic";
import { Context, Effect, Stream } from "effect";
import type { LanguageModel } from "effect/ai";
import { effect, model } from "src/index";
import type { EffectMuse, Failure } from "src/index";
import type { createMuse } from "src/utils/createMuse.fixture";

declare const muse: ReturnType<typeof createMuse>["muse"];
declare const languageModel: LanguageModel.LanguageModel;

type Identity<Type> = <Other>(value: Other) => Other extends Type ? 1 : 2;
type Equal<A, B> = Identity<A> extends Identity<B> ? true : false;

const { ask, stream } = effect(muse);
const fact = ask.fact({ topic: "space" });
const kept = ask.fact({ topic: "space" }, { for: "1" });

true satisfies Equal<
  Effect.Success<typeof fact>,
  { title: string; text: string }
>;
true satisfies Equal<Effect.Error<typeof fact>, Failure>;
true satisfies Equal<
  Failure["_tag"],
  "invalid" | "refused" | "cut off" | "too expensive" | "unavailable"
>;
true satisfies Equal<
  Exclude<Effect.Error<typeof kept>["_tag"], Failure["_tag"]>,
  "running"
>;

// Its output is what the schema makes of it, and what grows is what the model writes.
const length = stream.length("Moon").pipe(
  Stream.map((state) => {
    if (state.status === "done") {
      return state.data.text.toFixed();
    }

    return state.partial?.text ?? "";
  }),
);

true satisfies Equal<Stream.Success<typeof length>, string>;

const handled = fact.pipe(
  Effect.map(({ text }) => text),
  Effect.catchTags({
    invalid: ({ issues }) => Effect.succeed(issues.join()),
    refused: () => Effect.succeed("Ask for something else"),
    "cut off": () => Effect.succeed("Too long"),
    "too expensive": ({ because }) => Effect.succeed(because),
    unavailable: ({ again }) => Effect.succeed(again.in),
  }),
);

true satisfies Equal<Effect.Error<typeof handled>, never>;

export class Writer extends Context.Service<
  Writer,
  EffectMuse<typeof muse.prompts>
>()("Writer") {}

export const own = effect(muse.budget({ usd: 0.5 }));

export const claude = model(languageModel, {
  price: { in: 1, out: 5 },
  limit: (max_tokens) =>
    Context.make(AnthropicLanguageModel.Config, { max_tokens }),
});

export const bedrock = model(languageModel, {
  price: null,
  limit: (maxTokens) =>
    Context.make(AmazonBedrockLanguageModel.Config, {
      inferenceConfig: { maxTokens },
    }),
});

// @ts-expect-error A prompt that is not in the Muse.
ask.poem({ topic: "space" });

// @ts-expect-error The input is the one of the prompt.
export const wrong = ask.fact({ about: "space" });

export const running = fact.pipe(
  // @ts-expect-error `running` cannot come without `for`.
  Effect.catchTag("running", () => Effect.succeed(null)),
);

// @ts-expect-error A stream keeps nothing.
export const keeping = stream.fact({ topic: "space" }, { for: "1" });

// @ts-expect-error Without a limit nobody knows what a question costs at most.
model(languageModel, { price: { in: 1, out: 5 } });

model(languageModel, {
  price: null,
  limit: (maxTokens) =>
    // @ts-expect-error A limit that this provider does not know.
    Context.make(AnthropicLanguageModel.Config, { maxTokens }),
});
