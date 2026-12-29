import type { MuseDevtoolsOptions } from "src/types/MuseDevtoolsOptions";
import { createElement } from "src/utils/internal/createElement";
import { createPanel } from "src/utils/internal/createPanel";
import { openSource } from "src/utils/internal/openSource";
import { STYLES } from "src/utils/internal/STYLES";

/**
 * A panel that shows every question of a `Muse`: how it ended, which models were asked, what it cost and how long it took. It only reads `diagnostics`, so it asks nobody, and it has no text of a question or an answer.
 *
 * It is for you, and not for your users: it says what you pay.
 *
 * @example
 * ```ts
 * const devtools = new MuseDevtools({ url: "/muse-devtools" });
 *
 * devtools.mount(document.body);
 * ```
 */
export class MuseDevtools {
  #options: MuseDevtoolsOptions;
  #leave: (() => void) | null = null;

  constructor(options: MuseDevtoolsOptions) {
    this.#options = options;
  }

  /** Puts a button into this element, and the panel behind it. The second time it does nothing. */
  mount = (container: Element) => {
    if (this.#leave !== null) {
      return;
    }

    const host = createElement("div", "");
    const source = openSource(this.#options);
    const { elements, render } = createPanel(source);
    const forget = source.subscribe(render);

    host
      .attachShadow({ mode: "open" })
      .append(createElement("style", "", STYLES), ...elements);
    container.append(host);

    this.#leave = () => {
      forget();
      host.remove();
    };
  };

  /** Takes it away, and closes the line to the server. */
  unmount = () => {
    this.#leave?.();
    this.#leave = null;
  };
}
