import type { Page } from "@playwright/test";
import { expect, test } from "src/page.fixture";

const open = async (page: Page, room: string) => {
  const launcher = page.getByRole("button", {
    name: "Open the devtools of Muse",
  });

  await page.getByLabel("devtools", { exact: true }).fill(room);
  await launcher.click();

  return {
    launcher,
    panel: page.getByRole("region", { name: "Devtools of Muse" }),
  };
};

test("somebody watches a server, and sees every question with its models and its price", async ({
  page,
  request,
}, { testId }) => {
  const room = `/devtools/${testId}`;
  const { launcher, panel } = await open(page, testId);

  await expect(panel.getByText("Nobody has asked yet.")).toBeVisible();

  await request.post(`${room}/good`);
  await request.post(`${room}/busy`);
  await request.post(`${room}/wrong`);

  const questions = panel.getByRole("group");

  await expect(questions).toHaveCount(3);
  await expect(panel.getByText("for 3 questions")).toBeVisible();
  await expect(questions.first()).toContainText("invalid");
  await questions.nth(1).getByText("writer → backup").click();
  await expect(questions.nth(1).getByRole("table")).toContainText(
    "unavailable: too busy",
  );

  // What was open stays open when the next one comes.
  await request.post(`${room}/good`);
  await expect(questions).toHaveCount(4);
  await expect(questions.nth(2).getByRole("table")).toBeVisible();
  await expect(page.locator("body")).not.toContainText("secret");

  await panel.getByRole("button", { name: "Models" }).click();
  await expect(panel.getByRole("table", { name: "Models" })).toContainText(
    "unavailable: too busy ×1",
  );

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(launcher).toBeFocused();
  await expect(launcher).toContainText("2 with trouble");
});

test("a server that is started again is found again", async ({
  page,
  problems,
  request,
}, { testId }) => {
  const { panel } = await open(page, testId);

  await expect(panel.getByText("connected", { exact: true })).toBeVisible();
  await request.post(`/devtools/${testId}/cut`);
  await expect(panel.getByText("not connected")).toBeVisible();

  await request.post(`/devtools/${testId}/good`);
  await expect(panel.getByRole("group")).toHaveCount(1);
  await expect(panel.getByText("connected", { exact: true })).toBeVisible();

  // The browser says itself that a line broke.
  problems.splice(0);
});

test("whoever is not allowed hears what to look at", async ({
  page,
  problems,
}) => {
  const { panel } = await open(page, "closed");

  await expect(panel.getByText("Is `watch` at this address")).toBeVisible();
  expect(problems.splice(0).join()).toContain("404");
});
