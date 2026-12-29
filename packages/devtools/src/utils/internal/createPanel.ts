import type { Diagnostic } from "@priemskiyyy/muse";
import type { Line } from "src/types/internal/Line";
import type { Source } from "src/types/internal/Source";
import type { Tab } from "src/types/internal/Tab";
import { formatCount } from "src/utils/internal/formatCount";
import { createButton } from "src/utils/internal/createButton";
import { createElement } from "src/utils/internal/createElement";
import { createView } from "src/utils/internal/createView";
import { describeCost } from "src/utils/internal/describeCost";
import { isTrouble } from "src/utils/internal/isTrouble";
import { preferences } from "src/utils/internal/preferences";

const TABS: Tab[] = ["Questions", "Prompts", "Models"];

const NOBODY = "Nobody has asked yet.";

const MISSING =
  "Nothing answers there. Is `watch` at this address, and does its `allow` say yes? It tries again every two seconds.";

const LINES: { [One in Line]: { name: string; empty: string } } = {
  here: { name: "in this page", empty: NOBODY },
  opening: { name: "connecting", empty: "Waiting for the server." },
  open: { name: "connected", empty: NOBODY },
  lost: { name: "not connected", empty: MISSING },
};

const matches = ({ attempts, prompt, status }: Diagnostic, word: string) =>
  [prompt, status, ...attempts.map(({ model }) => model)].some((name) =>
    name.toLowerCase().includes(word),
  );

/** Whatever came after the last one that was cleared. The time does not say it: of two at once, the one that ended first may come second, because its costs are written first. */
const findNew = (all: Diagnostic[], cleared: string) =>
  all.slice(all.map((one) => JSON.stringify(one)).lastIndexOf(cleared) + 1);

/** The button and the panel behind it, and how they are drawn again. */
export const createPanel = (source: Source) => {
  const view = createView();
  const line = createElement("span", "line");
  const sum = createElement("span", "sum");
  const launcherSum = createElement("span", "sum");
  const trouble = createElement("span", "trouble");
  const search = createElement("input", "");

  const state: { tab: Tab; isOnlyTrouble: boolean; cleared: string } = {
    tab: TABS.find((tab) => tab === preferences.read("tab")) ?? "Questions",
    isOnlyTrouble: false,
    cleared: "",
  };

  const render = () => {
    const { line: way, list: all } = source.get();
    const { cleared, isOnlyTrouble, tab } = state;
    const word = search.value.trim().toLowerCase();
    const list = findNew(all, cleared);
    const bad = list.filter(isTrouble).length;
    const cost = describeCost(list.map((one) => one.cost));

    line.textContent = LINES[way].name;
    line.dataset["line"] = way;
    sum.textContent = `${cost} for ${formatCount(list.length, "question")}`;
    launcherSum.textContent = cost;
    trouble.textContent = `${bad} with trouble`;
    trouble.hidden = bad === 0;
    onlyTrouble.setAttribute("aria-pressed", `${isOnlyTrouble}`);

    for (const { button, name } of tabs) {
      button.setAttribute("aria-pressed", `${name === tab}`);
    }

    if (panel.hidden) {
      return;
    }

    const shown = list.filter(
      (one) => matches(one, word) && (!isOnlyTrouble || isTrouble(one)),
    );

    view.render(
      tab,
      shown,
      list.length === 0 ? LINES[way].empty : "No question fits.",
    );
  };

  const tabs = TABS.map((name) => ({
    name,
    button: createButton("", name, () => {
      state.tab = name;
      preferences.write("tab", name);
      render();
    }),
  }));

  const onlyTrouble = createButton("", "Only trouble", () => {
    state.isOnlyTrouble = !state.isOnlyTrouble;
    render();
  });

  const clear = createButton("", "Clear", () => {
    state.cleared = JSON.stringify(source.get().list.at(-1));
    render();
  });

  const show = (isOpen: boolean) => {
    panel.hidden = !isOpen;
    launcher.hidden = isOpen;
    preferences.write("open", `${isOpen}`);
    render();
  };

  const close = createButton("close", "×", () => {
    show(false);
    launcher.focus();
  });

  const launcher = createButton("launcher", "Muse", () => {
    show(true);
    close.focus();
  });

  const panel = createElement(
    "section",
    "panel",
    createElement(
      "header",
      "header",
      createElement("h2", "", "Muse"),
      line,
      sum,
      close,
    ),
    createElement(
      "div",
      "toolbar",
      ...tabs.map(({ button }) => button),
      search,
      onlyTrouble,
      clear,
    ),
    view.element,
  );

  launcher.append(launcherSum, trouble);
  launcher.setAttribute("aria-label", "Open the devtools of Muse");
  close.setAttribute("aria-label", "Close the devtools of Muse");
  panel.setAttribute("aria-label", "Devtools of Muse");
  search.type = "search";
  search.placeholder = "Prompt, status or model";
  search.setAttribute("aria-label", "Search");
  search.addEventListener("input", render);
  panel.addEventListener("keydown", ({ key }) => {
    if (key === "Escape") {
      close.click();
    }
  });

  show(preferences.read("open") === "true");

  return { elements: [launcher, panel], render };
};
