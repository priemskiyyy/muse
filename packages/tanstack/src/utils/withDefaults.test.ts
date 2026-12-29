import { withDefaults } from "src/utils/withDefaults";
import { expect, test } from "vitest";

test("the limit wins, and whatever stands beside it stays", () => {
  expect(
    withDefaults(
      { keep: "5m", options: { temperature: 0, num_predict: 9_999 } },
      { options: { num_predict: 9 } },
    ),
  ).toEqual({ keep: "5m", options: { temperature: 0, num_predict: 9 } });
  expect(withDefaults({ stops: ["a", "b"] }, { stops: ["c"] })).toEqual({
    stops: ["c"],
  });
});

test("no defaults are no trouble", () => {
  expect(withDefaults(undefined, { max_tokens: 9 })).toEqual({ max_tokens: 9 });
  expect(
    withDefaults({ options: null }, { options: { num_predict: 9 } }),
  ).toEqual({ options: { num_predict: 9 } });
});
