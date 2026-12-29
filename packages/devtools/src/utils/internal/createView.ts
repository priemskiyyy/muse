import type { Diagnostic } from "@priemskiyyy/muse";
import type { Tab } from "src/types/internal/Tab";
import { createElement } from "src/utils/internal/createElement";
import { createQuestion } from "src/utils/internal/createQuestion";
import { createTable } from "src/utils/internal/createTable";
import { listModels } from "src/utils/internal/listModels";
import { listPrompts } from "src/utils/internal/listPrompts";

/** What stands below the tabs. */
export const createView = () => {
  const element = createElement("div", "view");
  // A question that somebody has opened stays open when the next one comes.
  let rows = new Map<string, HTMLElement>();

  const listQuestions = (list: Diagnostic[]) => {
    const next = new Map<string, HTMLElement>();
    const seen = new Map<string, number>();

    for (const one of list) {
      const text = JSON.stringify(one);
      const count = seen.get(text) ?? 0;
      const key = `${count} ${text}`;

      seen.set(text, count + 1);
      next.set(key, rows.get(key) ?? createQuestion(one));
    }

    rows = next;

    return [...next.values()].reverse();
  };

  const views: { [Name in Tab]: (list: Diagnostic[]) => HTMLElement[] } = {
    Questions: listQuestions,
    Prompts: (list) => [createTable("Prompts", listPrompts(list))],
    Models: (list) => [createTable("Models", listModels(list))],
  };

  return {
    element,
    /** `empty` is what it says when there is nothing to show. */
    render: (tab: Tab, list: Diagnostic[], empty: string) => {
      if (list.length === 0) {
        element.replaceChildren(createElement("p", "empty", empty));

        return;
      }

      element.replaceChildren(...views[tab](list));
    },
  };
};
