import fc from "fast-check";
import { applyPatch } from "src/utils/internal/applyPatch";
import { createPatch } from "src/utils/internal/createPatch";
import { expect, test } from "vitest";
import { z } from "zod";

const Received = z.object({ keep: z.number(), add: z.string() });

test("a patch gives the next text, whatever the two are, also after it went over the line", () => {
  fc.assert(
    fc.property(
      fc.string({ unit: "binary" }),
      fc.string({ unit: "binary" }),
      fc.string({ unit: "binary" }),
      (same, before, after) => {
        const last = `${same}${before}`;
        const next = `${same}${after}`;
        const patch = createPatch(last, next);

        const wire = new TextDecoder().decode(
          new TextEncoder().encode(JSON.stringify(patch)),
        );

        const received = Received.parse(JSON.parse(wire));

        expect(applyPatch(last, received)).toBe(next);
        expect(patch.add.length).toBeLessThanOrEqual(after.length);
      },
    ),
  );
});

test("a letter that begins like the last one is not torn", () => {
  // Both have the same first half.
  const [moon, sun] = ["\u{1f31a}", "\u{1f31e}"];

  expect(applyPatch(moon, createPatch(moon, sun))).toBe(sun);
});
