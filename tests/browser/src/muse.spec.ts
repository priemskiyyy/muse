import { expect, test } from "src/page.fixture";

const MOON = { title: "Moon", text: "It drifts away." };

test("nobody has asked yet, and the page of the server wakes up", async ({
  page,
}) => {
  await expect(page.getByRole("status", { name: "status" })).toHaveText("idle");
});

test("an answer grows, and at its end there is the checked one, without a price and without a model", async ({
  ask,
  page,
  received,
}) => {
  const model = await ask("moon");

  await model.write({ title: "Mo" });
  await expect(page.getByText("Mo", { exact: true })).toBeVisible();
  await model.write({ title: "Moon", text: "It dri" });
  await expect(page.getByText("Moon It dri")).toBeVisible();
  await model.say(MOON);
  await expect(page.getByText("Moon: It drifts away.")).toBeVisible();

  await expect
    .poll(received)
    .toEqual([expect.stringContaining('"status":"done"')]);
  expect((await received()).join()).not.toMatch(
    /usd|cost|tokens|writer|attempts/,
  );
});

test("an answer that is wrong at the end goes away, and nobody hears what was wrong", async ({
  ask,
  page,
  received,
}) => {
  const model = await ask("long");

  await model.write({ title: "Moon" });
  await expect(page.getByText("Moon", { exact: true })).toBeVisible();
  await model.say({ title: "Moon", text: "x".repeat(41) });
  await expect(
    page.getByText("invalid", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByText("Moon")).toHaveCount(0);

  await expect
    .poll(received)
    .toEqual([expect.stringContaining('"status":"invalid"')]);
  expect((await received()).join()).not.toMatch(/issues|Too big/);
});

test("a new question stops the old one, and its answer is not heard", async ({
  ask,
  page,
}) => {
  const old = await ask("old");
  const next = await ask("new");

  await old.expectStopped(true);
  await old.say({ title: "Old", text: "" });
  await next.write({ title: "New" });

  await expect(page.getByText("New", { exact: true })).toBeVisible();
  await expect(page.getByText("Old")).toHaveCount(0);
});

test("a person stops the model on the server, and starts from the beginning", async ({
  ask,
  page,
}) => {
  const model = await ask("stop");

  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("status", { name: "status" })).toHaveText(
    "stopped",
  );
  await model.expectStopped(true);

  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByRole("status", { name: "status" })).toHaveText("idle");
});

test("StrictMode stops nothing by mistake, and leaving the screen stops the model", async ({
  ask,
  page,
}) => {
  const model = await ask("leave");

  await model.write({ title: "Mo" });
  await expect(page.getByText("Mo", { exact: true })).toBeVisible();
  await model.expectStopped(false);
  await page.getByRole("button", { name: "Leave" }).click();
  await model.expectStopped(true);
});

test("closing the tab stops the model", async ({ ask, page }) => {
  const model = await ask("close");

  await page.close();
  await model.expectStopped(true);
});

test("a line that breaks is unavailable, and what was there is gone", async ({
  ask,
  page,
  problems,
}) => {
  const model = await ask("break");

  await model.write({ title: "Mo" });
  await expect(page.getByText("Mo", { exact: true })).toBeVisible();
  await model.breakLine();
  await expect(page.getByText("Again in 3s")).toBeVisible();
  await model.expectStopped(true);

  // Chrome itself says that the line broke.
  await expect
    .poll(() => problems.splice(0))
    .toEqual([expect.stringContaining("ERR_")]);
});

test("without a provider a screen says so", async ({ page, problems }) => {
  await page.getByRole("button", { name: "Lose the provider" }).click();
  await expect(page.getByRole("alert")).toContainText("<MuseProvider");

  // React logs what a boundary has caught.
  expect(problems.splice(0).join()).toContain("<MuseProvider");
});
