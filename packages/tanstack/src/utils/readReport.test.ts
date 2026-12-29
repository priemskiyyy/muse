import type { Report } from "src/types/Report";
import { readReport } from "src/utils/readReport";
import { expect, test } from "vitest";

const PRICE = { in: 1, out: 4 };
const UNKNOWN = { usd: null, tokens: null };

const usage = { promptTokens: 100, completionTokens: 1, totalTokens: 101 };

const read = (more: Partial<Report>, isAnswered = false) =>
  readReport(
    {
      finish: null,
      error: null,
      usages: [],
      answer: null,
      text: "",
      looks: null,
      ...more,
    },
    { isAnswered, price: PRICE },
  );

test("the adapter for Gemini has the status only in the text of its error", () => {
  const error = {
    code: "provider-error",
    message: '{"error":{"code":429,"message":"One fact about space"}}',
  };

  expect(read({ error })).toEqual({
    status: "unavailable",
    because: "too busy",
    again: { in: "30s" },
    code: "provider-error",
    cost: { usd: 0, tokens: { in: 0, out: 0 } },
  });
});

test("the one for OpenRouter has it as its code", () => {
  expect(read({ error: { code: 502, message: "no" } })).toMatchObject({
    because: "broken",
    code: "502",
  });
});

test("an adapter may say when to come again", () => {
  expect(
    read({ error: { status: 429, retryAfterMs: 6_500, message: "no" } }),
  ).toMatchObject({ because: "too busy", again: { in: "7s" }, code: "429" });
});

test("whatever broke after it had begun was paid for, and nobody knows how much that was", () => {
  const error = { errorType: "overloaded_error", message: "no" };

  // Anthropic says at the beginning that it has written one token.
  expect(read({ error, usages: [usage], text: "{" }, true)).toEqual({
    status: "unavailable",
    because: "broken",
    again: { in: "30s" },
    code: "overloaded_error",
    cost: UNKNOWN,
  });
  expect(read({ error: { status: 529 } }, true).cost).toEqual(UNKNOWN);
  expect(read({ error: { status: 529 }, text: "{" }).cost).toEqual(UNKNOWN);
});

test.each([
  { code: "refusal", expected: { status: "refused" } },
  { code: "parse-error", expected: { status: "garbled" } },
  { code: "truncated-stream", expected: { because: "offline" } },
])("$code is the name that an adapter has for it", ({ code, expected }) => {
  expect(read({ error: { code, message: "no" } })).toMatchObject(expected);
});

test("a status that is no trouble does not say that it was free", () => {
  expect(read({ error: { status: 200 } }).cost).toEqual(UNKNOWN);
});

test("an error without a name after the end is about what the model wrote", () => {
  const cost = { usd: 0.000104, tokens: { in: 100, out: 1 } };

  expect(read({ error: { message: "no" }, usages: [usage] })).toEqual({
    status: "garbled",
    cost,
  });
  expect(read({ error: { message: "no" } })).toMatchObject({
    because: "broken",
    code: "unknown",
    cost: UNKNOWN,
  });
});

test("whoever says nothing at all is offline", () => {
  expect(read({})).toMatchObject({ because: "offline", cost: UNKNOWN });
});
