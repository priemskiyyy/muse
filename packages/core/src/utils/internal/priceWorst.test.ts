import { priceWorst } from "src/utils/internal/priceWorst";
import { image } from "src/utils/image";
import { say } from "src/utils/say";
import { expect, test } from "vitest";

const question = { say: [say("ab")], json: {}, maxTokens: 10, tools: null };

test("every byte may be a token, and so may everything that is written around", () => {
  // Two for the text, two for `{}`, and 500 for what others write around it.
  expect(priceWorst({ ...question, price: { in: 1, out: 4 } })).toBe(544);
  expect(
    priceWorst({ ...question, say: [say("€")], price: { in: 1, out: 4 } }),
  ).toBe(545);
});

test("a kept token may be dearer than another one, and that is worse", () => {
  expect(
    priceWorst({
      ...question,
      price: { in: 1, out: 4, cache: { read: 0.1, write: 2 } },
    }),
  ).toBe(1_048);
  expect(
    priceWorst({
      ...question,
      price: { in: 1, out: 4, cache: { read: 0.1, write: 1 } },
    }),
  ).toBe(544);
});

test("a picture has a price, or nobody knows it", () => {
  const photo = image("https://x.test/a.png");
  const say = [photo, photo];

  expect(
    priceWorst({ ...question, say, price: { in: 0, out: 0, image: 0.01 } }),
  ).toBe(20_000);
  expect(priceWorst({ ...question, say, price: { in: 0, out: 0 } })).toBeNull();
  expect(priceWorst({ ...question, price: null })).toBeNull();
});
