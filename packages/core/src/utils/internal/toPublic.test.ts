import type { AnyAnswer } from "src/types/internal/AnyAnswer";
import { respondWith } from "src/utils/internal/respondWith";
import { toPublic } from "src/utils/internal/toPublic";
import { expect, onTestFinished, test, vi } from "vitest";

const NOW = 1_000_000;

test.each([
  { lasts: 4_200, in: "5s", header: "5" },
  { lasts: 5_000, in: "5s", header: "5" },
  { lasts: 1, in: "1s", header: "1" },
  // The other server is slower than it said. Nobody asks again in no time.
  { lasts: 0, in: "1s", header: "1" },
  { lasts: -9_000, in: "1s", header: "1" },
])(
  "somebody else has the question for $lasts ms more, so come again in $in",
  async ({ header, in: wait, lasts }) => {
    vi.useFakeTimers({ now: NOW });

    onTestFinished(() => {
      vi.useRealTimers();
    });

    const running: AnyAnswer = {
      status: "running",
      until: new Date(NOW + lasts),
    };

    const response = respondWith(toPublic(running));

    expect(response.headers.get("retry-after")).toBe(header);
    expect(await response.json()).toEqual({
      status: "running",
      again: { in: wait },
    });
  },
);

test("the header has whole seconds, and never fewer than there are", () => {
  const { headers } = respondWith({
    status: "unavailable",
    again: { in: "1200ms" },
  });

  expect(headers.get("retry-after")).toBe("2");
});
