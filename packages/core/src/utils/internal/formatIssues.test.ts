import { formatIssues } from "src/utils/internal/formatIssues";
import { expect, test } from "vitest";

test("an issue says where it is, however the schema writes a path", () => {
  expect(
    formatIssues([
      { message: "Too long" },
      { message: "Too long", path: [] },
      { message: "Too long", path: ["scenes", 0, "title"] },
      { message: "Too long", path: [{ key: "scenes" }, { key: 0 }] },
      { message: "Too long", path: [Symbol("scenes")] },
    ]),
  ).toEqual([
    "Too long",
    "Too long",
    "scenes.0.title: Too long",
    "scenes.0: Too long",
    "Symbol(scenes): Too long",
  ]);
});
