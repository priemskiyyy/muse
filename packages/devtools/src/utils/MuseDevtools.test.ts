// @vitest-environment jsdom
import type { Attempt, Diagnostic } from "@priemskiyyy/muse";
import {
  createDiagnostic,
  createWatched,
  openPanel,
} from "src/testing/openPanel.fixture";
import { MuseDevtools } from "src/utils/MuseDevtools";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

const FREE = { usd: 0, tokens: null };

const FIRST = { model: "writer", cost: FREE, took: 7 };

const BUSY: Attempt = {
  model: "writer",
  status: "unavailable",
  because: "too busy",
  code: "429",
  cost: FREE,
  took: 40,
};

const SECOND: Attempt = {
  model: "backup",
  status: "said",
  cost: { usd: 0.002, tokens: { in: 10, out: 5 } },
  took: 1_200,
};

test("a button says what it has cost so far, and opens the panel", () => {
  const { add, muse } = createWatched(createDiagnostic());

  const { launcher, open, panel, press, readQuestions } = openPanel({
    muse,
  });

  expect(panel.hidden).toBe(true);
  expect(launcher.textContent).toBe("Muse$0.00030 with trouble");

  open();
  expect(panel.hidden).toBe(false);
  expect(launcher.hidden).toBe(true);
  expect(panel.textContent).toContain("in this page");
  expect(panel.textContent).toContain("$0.0003 for 1 question");
  expect(readQuestions()).toEqual([
    expect.stringMatching(
      /^\d\d:\d\d:00 \| fact \| done \| \$0\.0003 \| 812 ms \| writer$/,
    ),
  ]);

  add(createDiagnostic({ prompt: "cut", status: "refused" }));
  expect(readQuestions()).toHaveLength(2);
  expect(readQuestions()[0]).toContain("cut | refused");
  expect(panel.textContent).toContain("$0.0006 for 2 questions");

  press("Close the devtools of Muse");
  expect(panel.hidden).toBe(true);
  expect(launcher.textContent).toContain("1 with trouble");
});

test("behind a question stands what every model has done", () => {
  const { muse } = createWatched(
    createDiagnostic({
      store: "kept",
      attempts: [
        BUSY,
        { ...FIRST, status: "unavailable", because: "offline" },
        {
          ...SECOND,
          tools: [
            { tool: "weather", status: "ran", took: 120 },
            { tool: null, status: "unknown", took: 0 },
          ],
        },
      ],
    }),
  );

  const { open, panel, readTable, screen } = openPanel({ muse });

  open();

  expect(readTable("Attempts")).toEqual([
    "Model | Ended | Code | Tokens | Cost | Time | Tools",
    "writer | unavailable: too busy | 429 | unknown | $0.00 | 40 ms | ",
    "writer | unavailable: offline |  | unknown | $0.00 | 7 ms | ",
    "backup | said |  | 10 in, 5 out | $0.002 | 1.2 s | weather: ran, 120 ms, a tool that is not there: unknown, 0 ms",
  ]);
  expect(panel.textContent).toContain(
    "The answer is kept, and the next one gets it for free.",
  );
  // It ended well, and has cost time.
  expect(screen.getByRole("group").dataset["tone"]).toBe("warn");
});

test("a column with nothing in it is not there, and neither is a table without attempts", () => {
  const { add, muse } = createWatched(createDiagnostic());
  const { open, panel, readTable, screen } = openPanel({ muse });

  open();
  expect(readTable("Attempts")[0]).toBe("Model | Ended | Tokens | Cost | Time");

  add(createDiagnostic({ store: "found", attempts: [], cost: FREE }));
  expect(screen.getAllByRole("table")).toHaveLength(1);
  expect(panel.textContent).toMatch(/nobody was asked/);
});

const TONES: { [Status in Diagnostic["status"]]: string } = {
  done: "good",
  running: "quiet",
  stopped: "quiet",
  invalid: "bad",
  refused: "bad",
  "cut off": "bad",
  unavailable: "bad",
  "too expensive": "bad",
  failed: "bad",
};

test("every way to end has its colour, and the bad ones say what to do", () => {
  const { add, muse } = createWatched();
  const { open, panel, screen } = openPanel({ muse });

  open();
  expect(panel.textContent).toContain("Nobody has asked yet.");

  for (const status of [
    "done",
    "running",
    "stopped",
    "invalid",
    "refused",
    "cut off",
    "unavailable",
    "too expensive",
    "failed",
  ] satisfies Diagnostic["status"][]) {
    add(createDiagnostic({ status, attempts: [] }));

    const [newest] = screen.getAllByRole("group");

    expect(newest?.dataset["tone"]).toBe(TONES[status]);
    // One line with the numbers, and one that says what to do.
    expect(newest?.childElementCount).toBe(status === "done" ? 1 : 2);
  }
});

test("a cost that nobody knows is no zero, also in a sum", () => {
  const unknown = { usd: null, tokens: null };

  const { muse } = createWatched(
    createDiagnostic(),
    createDiagnostic({ cost: unknown }),
  );

  const { launcher, open, panel, readQuestions } = openPanel({ muse });

  open();
  expect(readQuestions()[0]).toContain("done | unknown");
  expect(panel.textContent).toContain("$0.0003 and 1 unknown for 2 questions");
  expect(launcher.textContent).toContain("$0.0003 and 1 unknown");
});

test("a store or a book that broke is trouble", () => {
  const { muse } = createWatched(
    createDiagnostic({ store: "broken" }),
    createDiagnostic({ costs: "broken" }),
    createDiagnostic({ store: "let go" }),
  );

  const { launcher, open, panel, press, readQuestions } = openPanel({ muse });

  expect(launcher.textContent).toContain("2 with trouble");

  open();
  press("Only trouble");
  expect(readQuestions()).toHaveLength(2);
  expect(panel.textContent).toMatch(/The next one pays again/);
  expect(panel.textContent).toMatch(/could not be written down/);

  press("Only trouble");
  expect(readQuestions()).toHaveLength(3);
});

const createDay = () =>
  createWatched(
    createDiagnostic({ took: 100 }),
    createDiagnostic({ took: 9_000, attempts: [BUSY, SECOND] }),
    createDiagnostic({ took: 200, store: "found", attempts: [], cost: FREE }),
    createDiagnostic({ prompt: "cut", status: "refused" }),
  );

test("a row for every prompt, and for every model", () => {
  const { muse } = createDay();
  const { open, press, readTable, screen } = openPanel({ muse });

  open();
  press("Prompts");
  expect(readTable("Prompts")).toEqual([
    "Prompt | Asked | Done | Kept before | Cost | Time",
    "fact | 3 | 100% | 1 | $0.0006 | 200 ms",
    "cut | 1 | 0% | 0 | $0.0003 | 812 ms",
  ]);

  press("Models");
  expect(readTable("Models")).toEqual([
    "Model | Attempts | Good | Trouble | Cost | Time",
    "writer | 3 | 67% | unavailable: too busy ×1 | $0.0006 | 800 ms",
    "backup | 1 | 100% |  | $0.002 | 1.2 s",
  ]);
  expect(
    screen.getByRole("button", { name: "Models" }).getAttribute("aria-pressed"),
  ).toBe("true");
});

test("a search finds a prompt, a status and a model", () => {
  const { muse } = createDay();

  const { open, panel, press, readQuestions, readTable, search } = openPanel({
    muse,
  });

  open();
  search(" CUT ");
  expect(readQuestions()).toHaveLength(1);
  search("refused");
  expect(readQuestions()).toHaveLength(1);
  search("backup");
  expect(readQuestions()).toHaveLength(1);
  press("Prompts");
  expect(readTable("Prompts")).toHaveLength(2);
  search("nothing");
  expect(panel.textContent).toContain("No question fits.");
});

test("Clear forgets what was there, and shows what comes", () => {
  const { add, muse } = createWatched();
  const { launcher, open, panel, press, readQuestions } = openPanel({ muse });

  open();
  press("Clear");
  add(createDiagnostic({ at: 1, status: "refused" }));
  expect(readQuestions()).toHaveLength(1);

  press("Clear");
  expect(panel.textContent).toContain("Nobody has asked yet.");
  expect(launcher.textContent).toContain("Muse$0.000 with trouble");

  // Two of them can be over in the same millisecond.
  add(createDiagnostic({ at: 1 }));
  expect(readQuestions()).toHaveLength(1);

  // The first one to end may be the last one to come, because its costs are written first.
  add(createDiagnostic({ at: 0 }));
  expect(readQuestions()).toHaveLength(2);
});

test("Clear before the first question clears nothing", () => {
  const { add, muse } = createWatched();
  const { open, press, readQuestions } = openPanel({ muse });

  open();
  press("Clear");
  add(createDiagnostic(), createDiagnostic({ at: 1 }));
  expect(readQuestions()).toHaveLength(2);
});

test("what is open stays open, also between two that are the same", () => {
  const same = createDiagnostic();
  const { add, muse } = createWatched(same, same);
  const { open, press, screen } = openPanel({ muse });

  open();

  const [, first] = screen.getAllByRole("group");

  first?.setAttribute("open", "");
  add(same);

  expect(
    screen.getAllByRole("group").map((one) => one.hasAttribute("open")),
  ).toEqual([false, false, true]);

  press("Models");
  press("Questions");
  expect(screen.getAllByRole("group")[2]).toBe(first);
});

test("it opens as it was left", () => {
  const { muse } = createDay();
  const first = openPanel({ muse });

  first.open();
  first.press("Models");
  first.devtools.unmount();

  const second = openPanel({ muse });

  expect(second.panel.hidden).toBe(false);
  expect(second.readTable("Models")).toHaveLength(3);

  second.panel.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
  expect(second.panel.hidden).toBe(false);
  second.panel.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  expect(second.panel.hidden).toBe(true);
  expect(second.root.activeElement).toBe(second.launcher);
  second.devtools.unmount();

  expect(openPanel({ muse }).panel.hidden).toBe(true);
});

test("a browser that remembers nothing shows it anyway", () => {
  const refuse = () => {
    throw new Error("The operation is insecure.");
  };

  vi.spyOn(Storage.prototype, "getItem").mockImplementation(refuse);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(refuse);

  const { open, panel } = openPanel({ muse: createDay().muse });

  open();
  expect(panel.hidden).toBe(false);
});

test("it leaves nothing behind, and comes once", () => {
  const { count, muse } = createWatched();
  const devtools = new MuseDevtools({ muse });

  document.body.replaceChildren();
  devtools.unmount();
  devtools.mount(document.body);
  devtools.mount(document.body);
  expect(document.body.childElementCount).toBe(1);
  expect(count()).toBe(1);

  devtools.unmount();
  devtools.unmount();
  expect(document.body.childElementCount).toBe(0);
  expect(count()).toBe(0);

  devtools.mount(document.body);
  expect(document.body.childElementCount).toBe(1);
  devtools.unmount();
});
