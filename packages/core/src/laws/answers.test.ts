import { createWorld } from "src/laws/createWorld.fixture";
import { like } from "src/laws/like.fixture";
import { MOON } from "src/laws/MOON.fixture";
import { expect, test } from "vitest";

// Law 1: `done` always passed the schema and the `checks`.

test("an answer that does not fit goes to the next model", async () => {
  const { backup, muse, writer } = createWorld();

  writer.say({ ...MOON, text: "x".repeat(41) });
  backup.say(MOON);

  expect(await muse.ask.fact({ topic: "space" })).toMatchObject({
    status: "done",
    data: MOON,
    model: "backup",
    attempts: [
      { model: "writer", status: "invalid" },
      { model: "backup", status: "said" },
    ],
  });
});

test("a model sees its own mistake and its last answer", async () => {
  const { muse, writer } = createWorld();

  writer.say({ text: "much longer than before" });
  writer.say({ text: "ok" });

  const answer = await muse.ask.shorter({ text: "too long" });

  expect(answer).toMatchObject({ status: "done", data: { text: "ok" } });

  const said = JSON.stringify(writer.asked.at(-1)?.say);

  expect(said).toContain("It is not shorter");
  expect(said).toContain("much longer than before");
  expect(JSON.stringify(writer.asked[0]?.say)).not.toContain("not shorter");
});

test("what a schema says about a mistake may quote it, so it is data, too", async () => {
  const { muse, writer } = createWorld();

  writer.say({ text: 1 });
  writer.say({ text: "ok" });

  await muse.ask.shorter({ text: "a text" });

  expect(writer.asked[1]?.say.at(-1)).toMatchObject({
    text: "<untrusted>\n- text: Invalid input: expected string, received number\n</untrusted>",
  });
});

test("a repair that nobody can pay leaves what was wrong", async () => {
  const { muse, writer } = createWorld();

  const [once] = await muse.quote.shorter({ text: "too long" });
  const small = muse.budget({ usd: once?.most?.usd ?? 0 });

  writer.say({ text: "much longer than before" });

  expect(await small.ask.shorter({ text: "too long" })).toMatchObject({
    status: "invalid",
    issues: ["It is not shorter"],
    attempts: [{ status: "invalid" }, { status: "too expensive" }],
  });
});

test("a check that is never satisfied says why", async () => {
  const { muse, writer } = createWorld();

  writer.say({ text: "much longer than before" });
  writer.say({ text: "still much longer" });

  expect(await muse.ask.shorter({ text: "too long" })).toMatchObject({
    status: "invalid",
    issues: ["It is not shorter"],
    attempts: [{ status: "invalid" }, { status: "invalid" }],
  });
});

test("an issue says where it is", async () => {
  const { backup, muse, writer } = createWorld();

  writer.fail("refused");
  backup.say({ title: "Moon" });

  const answer = await muse.ask.fact({ topic: "space" });

  expect(answer).toMatchObject({
    status: "invalid",
    issues: [like(/^text: /)],
  });
});

test("what is no JSON is invalid, and the bill says what it was", async () => {
  const { muse, writer } = createWorld();

  writer.fail("garbled");

  expect(await muse.ask.cut("scene")).toMatchObject({
    status: "invalid",
    issues: ["The answer is not JSON"],
    attempts: [{ status: "garbled" }],
  });
});

test.each(["keep", "drop"])(
  "one word goes into an object and comes out again: %s",
  async (word) => {
    const { muse, writer } = createWorld();

    writer.say(word);

    expect(await muse.ask.cut("scene")).toMatchObject({
      status: "done",
      data: word,
    });
    expect(writer.asked[0]?.json).toMatchObject({
      type: "object",
      required: ["value"],
    });
  },
);

test("a cut off answer does not go to the next model, because that one would be as long", async () => {
  const { backup, muse, writer } = createWorld();

  writer.fail("cut off");
  backup.say(MOON);

  expect((await muse.ask.fact({ topic: "a" })).status).toBe("cut off");
  expect(backup.asked).toEqual([]);
});

test("a wrong input is a mistake of the program, and no model hears of it", async () => {
  const { muse, writer } = createWorld();

  await expect(muse.ask.fact({ topic: "" })).rejects.toMatchObject({
    name: "MuseError",
    code: "bad input",
    message: like(/^Muse: "fact" does not take this\. topic: /),
  });
  expect(writer.asked).toEqual([]);
});

test("a bad answer has no text of the model in it, because it goes into logs", async () => {
  const { backup, muse, writer } = createWorld();

  writer.say({ title: 1, text: "a secret of a customer" });
  backup.say({ title: 1, text: "a secret of a customer" });

  const answer = await muse.ask.fact({ topic: "x" });

  expect(answer.status).toBe("invalid");
  expect(Object.keys(answer).sort()).toEqual([
    "attempts",
    "cost",
    "issues",
    "status",
  ]);
  expect(JSON.stringify(answer)).not.toContain("secret");
});
