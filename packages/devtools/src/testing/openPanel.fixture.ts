import type { Diagnostic } from "@priemskiyyy/muse";
import { within } from "@testing-library/dom";
import type { MuseDevtoolsOptions } from "src/types/MuseDevtoolsOptions";
import { MuseDevtools } from "src/utils/MuseDevtools";

const COST = { usd: 0.0003, tokens: { in: 100, out: 50 } };

/** A question that ended well, or how you say. */
export const createDiagnostic = (
  different: Partial<Diagnostic> = {},
): Diagnostic => ({
  at: Date.UTC(2026, 11, 28, 9, 30),
  prompt: "fact",
  status: "done",
  took: 812,
  store: null,
  costs: null,
  cost: COST,
  attempts: [{ model: "writer", status: "said", cost: COST, took: 800 }],
  ...different,
});

/** A Muse that does what the test says. */
export const createWatched = (...first: Diagnostic[]) => {
  const listeners = new Set<() => void>();
  let list = first;

  return {
    count: () => listeners.size,
    add: (...next: Diagnostic[]) => {
      list = [...list, ...next];

      for (const listener of listeners) {
        listener();
      }
    },
    muse: {
      diagnostics: {
        get: () => list,
        subscribe: (listener: () => void) => {
          listeners.add(listener);

          return () => {
            listeners.delete(listener);
          };
        },
      },
    },
  };
};

const toElement = (node: Node) => {
  if (!(node instanceof HTMLElement)) {
    throw new Error("this is no element");
  }

  return node;
};

const readCells = (row: Element) =>
  Array.from(row.children, ({ textContent }) => textContent).join(" | ");

/** The line that stands there while a question is closed. */
const readRow = ({ firstElementChild: line }: Element) => {
  if (line === null) {
    throw new Error("a question says nothing");
  }

  return readCells(line);
};

/** The panel in the page, and what somebody finds in it. */
export const openPanel = (options: MuseDevtoolsOptions) => {
  const devtools = new MuseDevtools(options);

  document.body.replaceChildren();
  devtools.mount(document.body);

  const root = document.body.firstElementChild?.shadowRoot;

  if (!root) {
    throw new Error("nothing was mounted");
  }

  const [, launcher, panel] = Array.from(root.childNodes, toElement);

  if (launcher === undefined || panel === undefined) {
    throw new Error("it has no button, or no panel");
  }

  const screen = within(panel);

  return {
    devtools,
    launcher,
    panel,
    screen,
    root,
    open: () => launcher.click(),
    press: (name: string) => screen.getByRole("button", { name }).click(),
    search: (word: string) => {
      const input = screen.getByRole<HTMLInputElement>("searchbox");

      input.value = word;
      input.dispatchEvent(new Event("input"));
    },
    /** Every question as one line, the newest first. */
    readQuestions: () => screen.queryAllByRole("group").map(readRow),
    readTable: (name: string) =>
      within(screen.getByRole("table", { name }))
        .getAllByRole("row")
        .map(readCells),
  };
};
