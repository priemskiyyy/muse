import type { Shown } from "src/types/internal/Shown";

/** Shows what a model writes. When the next attempt begins, it takes away what belongs to the last one. */
export class Screen {
  #show;
  #isUsed = false;

  constructor(show: (shown: Shown) => void) {
    this.#show = show;
  }

  begin(attempt: Omit<Shown, "partial">) {
    if (this.#isUsed) {
      this.#show({ partial: null, ...attempt });
    }

    return (partial: unknown) => {
      this.#isUsed = true;
      this.#show({ partial, ...attempt });
    };
  }
}
