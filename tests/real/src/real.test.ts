import { createBudget, findRepeats, Muse } from "@priemskiyyy/muse";
import type { Diagnostic } from "@priemskiyyy/muse";
import { createLines } from "src/createLines.fixture";
import { prompts } from "src/prompts.fixture";
import { afterAll, describe, expect, test } from "vitest";

/** For everything here together. Whatever does not fit is not asked. */
const budget = createBudget({ usd: 1 });
const lines = createLines(process.env);
const asked: { line: string; all: () => Diagnostic[] }[] = [];

test("there is somebody to ask", () => {
  expect(
    lines.length,
    "Set `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`, or both. All of it costs less than a dollar.",
  ).toBeGreaterThan(0);
});

describe.each(lines)("$name", ({ embedder, name, nobody, writer }) => {
  const muse = new Muse({ models: { writer, nobody }, prompts, budget });

  asked.push({ line: name, all: () => muse.diagnostics.get() });

  test("answers, for no more than the worst price", async () => {
    const input = { topic: "the Moon" };
    const [quote] = await muse.quote.fact(input);
    const answer = await muse.ask.fact(input);

    expect(answer).toMatchObject({ status: "done" });
    expect(answer.cost.tokens).not.toBeNull();
    expect(answer.cost.usd).toBeGreaterThan(0);
    expect(answer.cost.usd).toBeLessThanOrEqual(quote?.most?.usd ?? 0);
  });

  test("takes every kind of field, and a missing one is missing", async () => {
    const answer = await muse.ask.card({ city: "Berlin" });

    expect(answer).toMatchObject({ status: "done" });
    expect(answer).not.toHaveProperty("data.motto", null);
    expect(answer).not.toHaveProperty("data.language", null);
  });

  test("calls a tool, and answers with what it said", async () => {
    const answer = await muse.ask.weather({ city: "Berlin" });

    expect(answer).toMatchObject({
      status: "done",
      data: { degrees: -73.4 },
      attempts: [{ tools: [{ tool: "measure", status: "ran" }] }],
    });
  });

  test("writes while somebody watches", async () => {
    const run = muse.stream.fact({ topic: "the sea" });
    const seen: unknown[] = [];

    run.subscribe(() => {
      const state = run.get();

      if (state.status === "writing") {
        seen.push(state.partial);
      }
    });

    expect(await run.answer).toMatchObject({ status: "done" });
    expect(seen.length).toBeGreaterThan(0);
  });

  test("stops in the middle", async () => {
    const run = muse.stream.fact({ topic: "the wind" });

    run.subscribe(() => {
      if (run.get().status === "writing") {
        run.stop();
      }
    });

    expect(await run.answer).toMatchObject({ status: "stopped" });
  });

  test("is cut off where the limit is, and that is paid", async () => {
    const answer = await muse.ask.short({ topic: "the Moon" });

    expect(answer).toMatchObject({ status: "cut off" });
    expect(answer.cost.usd).toBeGreaterThan(0);
  });

  test("sees a picture", async () => {
    expect(await muse.ask.color(null)).toMatchObject({
      status: "done",
      data: { color: "red" },
    });
  });

  test("a model that does not exist costs nothing", async () => {
    expect(await muse.ask.nobody({ topic: "the Moon" })).toMatchObject({
      status: "unavailable",
      because: "broken",
      cost: { usd: 0 },
    });
  });

  if (embedder !== undefined) {
    test("finds the texts that say the same", async () => {
      const { embed } = new Muse({ models: { embedder }, prompts: {}, budget });

      const answer = await embed(
        [
          "The Moon moves away from the Earth by 4 cm each year.",
          "Octopuses have three hearts.",
          "Every year the Moon gets about four centimeters farther from us.",
        ],
        { models: ["embedder"] },
      );

      if (answer.status !== "done") {
        throw new Error(`It is ${answer.status}`);
      }

      expect(findRepeats(answer.data, { from: 0.6 })).toMatchObject([
        { of: 0, index: 2 },
      ]);
    });
  }
});

afterAll(() => {
  const rows = asked.flatMap(({ all, line }) =>
    all().map(({ cost, prompt, status, took }) =>
      [
        line.padEnd(32),
        prompt.padEnd(8),
        status.padEnd(12),
        `${took} ms`.padStart(9),
        cost.usd === null ? "nobody knows" : `$${cost.usd.toFixed(6)}`,
      ].join("  "),
    ),
  );

  process.stdout.write(
    `\n${rows.join("\n")}\n\nSpent $${budget.spent().toFixed(6)} of $1.\n`,
  );
});
