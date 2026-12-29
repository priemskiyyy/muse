import { test as base, expect } from "@playwright/test";

type Fixtures = {
  /** What the browser logged. Every test ends with none of it. */
  problems: string[];
  /** Whatever came from the server from now on, as it went over the line. */
  received: () => Promise<string[]>;
  /** Asks about a topic that no other test has. */
  ask: (name: string) => Promise<{
    write: (partial: object) => Promise<void>;
    say: (value: object) => Promise<void>;
    breakLine: () => Promise<void>;
    expectStopped: (isStopped: boolean) => Promise<void>;
  }>;
};

export const test = base.extend<Fixtures>({
  problems: [
    async ({ page }, use) => {
      const problems: string[] = [];

      page.on("console", (message) => {
        if (["error", "warning"].includes(message.type())) {
          problems.push(message.text());
        }
      });
      page.on("pageerror", (error) => problems.push(error.message));

      await use(problems);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
  received: async ({ page }, use) => {
    // Chromium keeps no body of an answer that a page has read in pieces. So the page makes a copy.
    const received = await page.evaluateHandle(() => {
      const texts: string[] = [];
      const { fetch } = window;

      window.fetch = async (...asked) => {
        const response = await fetch(...asked);

        if (response.url.includes("/muse/")) {
          response
            .clone()
            .text()
            .then(
              (text) => texts.push(text),
              (error: unknown) => texts.push(String(error)),
            );
        }

        return response;
      };

      return texts;
    });

    await use(() => received.jsonValue());
  },
  page: async ({ page }, use) => {
    await page.goto("/");
    await page.waitForSelector("html[data-awake=yes]", { state: "attached" });
    await use(page);
  },
  ask: async ({ page, request }, use, { testId, repeatEachIndex }) => {
    await use(async (name) => {
      const topic = `topic-${name}_${testId.replace(/\W/g, "_")}_${repeatEachIndex}`;
      const url = `/models/${topic}`;

      const look = async (): Promise<unknown> => {
        const response = await request.get(url);

        return response.json();
      };

      await page.getByRole("textbox", { name: "topic" }).fill(topic);
      await page.getByRole("button", { name: "Ask" }).click();

      await expect.poll(look).toMatchObject({ isAsked: true });

      return {
        write: async (data) => {
          await request.post(`${url}/write`, { data });
        },
        say: async (data) => {
          await request.post(`${url}/say`, { data });
        },
        breakLine: async () => {
          await request.post(`${url}/break`);
        },
        expectStopped: async (isStopped) => {
          await expect.poll(look).toMatchObject({ isStopped });
        },
      };
    });
  },
});

export { expect };
