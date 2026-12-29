import type { ObservableValue } from "src/types/ObservableValue";
import { reportError } from "src/utils/internal/reportError";

export class Value<Type> implements ObservableValue<Type> {
  #value: Type;
  #listeners = new Set<() => void>();

  constructor(value: Type) {
    this.#value = value;
  }

  get = () => this.#value;

  subscribe = (listener: () => void) => {
    // One function may subscribe twice, and each of them leaves by itself.
    const own = () => listener();

    this.#listeners.add(own);

    return () => {
      this.#listeners.delete(own);
    };
  };

  set = (value: Type) => {
    this.#value = value;

    for (const listener of [...this.#listeners]) {
      try {
        listener();
      } catch (error) {
        // A screen with a mistake must not look like a model that broke.
        reportError(error);
      }
    }
  };
}
