import { usd } from "src/utils/usd";
import { expect, test } from "vitest";

test("dollars are whole millionths, also where a computer says a little less", () => {
  expect([usd(50), usd(2.01), usd(0.000249), usd(0.0000019), usd(0)]).toEqual([
    50_000_000, 2_010_000, 249, 1, 0,
  ]);
});
