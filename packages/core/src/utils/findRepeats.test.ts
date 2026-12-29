import { findRepeats } from "src/utils/findRepeats";
import { expect, test } from "vitest";

test("it finds the later one, and names the one that is most alike", () => {
  const repeats = findRepeats(
    [
      [1, 0],
      [0, 1],
      [2, 0.2],
      [0.1, 3],
    ],
    { from: 0.9 },
  );

  expect(repeats.map(({ index, of }) => [index, of])).toEqual([
    [2, 0],
    [3, 1],
  ]);
  expect(repeats[0]?.likeness).toBeCloseTo(0.995, 3);
  expect(repeats[1]?.likeness).toBeCloseTo(0.999, 3);
});

test("a repeat has no repeats of its own, or a chain would lead away step by step", () => {
  const turn = (degrees: number) => [
    Math.cos((degrees * Math.PI) / 180),
    Math.sin((degrees * Math.PI) / 180),
  ];

  const repeats = findRepeats([0, 20, 40, 60].map(turn), {
    from: Math.cos((25 * Math.PI) / 180),
  });

  expect(repeats.map(({ index, of }) => [index, of])).toEqual([
    [1, 0],
    [3, 2],
  ]);
});

test("a vector of zeros is like nobody", () => {
  expect(
    findRepeats(
      [
        [0, 0],
        [0, 0],
        [1, 0],
      ],
      { from: 0.1 },
    ),
  ).toEqual([]);

  // And it does not stand before the one that is.
  expect(
    findRepeats(
      [
        [0, 0],
        [1, 0],
        [2, 0],
      ],
      { from: 0.9 },
    ),
  ).toEqual([{ index: 2, of: 1, likeness: 1 }]);
});

test.each([{ vectors: [[1, 0], [1]] }, { vectors: [[1], [1, 0]] }])(
  "vectors of two models are refused, when their length tells",
  ({ vectors }) => {
    expect(() => findRepeats(vectors, { from: 0.9 })).toThrow(
      "more than one model",
    );
  },
);
