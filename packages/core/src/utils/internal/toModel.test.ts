import { createMockEmbedder } from "src/mock/createMockEmbedder";
import { toModel } from "src/utils/internal/toModel";
import { expect, test } from "vitest";

test("it takes the texts of a question, and has no eyes", async () => {
  const { asked, model } = createMockEmbedder();

  const said = await toModel(model).ask({
    prompt: "embed",
    say: [
      { type: "image", url: "https://example.com/moon.png" },
      { type: "text", text: "moon" },
    ],
    json: {},
    maxTokens: 1,
    signal: new AbortController().signal,
  });

  expect(said).toMatchObject({ status: "said" });
  expect(asked).toEqual([["moon"]]);
});
