import type { Running } from "src/types/Running";
import type { Store } from "src/types/Store";
import type { Taken } from "src/types/Taken";
import { createId } from "src/utils/internal/createId";

/** For what comes after the model: the schema, the checks, and the way to the store. */
const SPARE = 30_000;

/**
 * The right to ask a question, for as long as one attempt may take. Before the next attempt it is taken again. So nobody waits long for a server that is gone.
 */
export class Lease {
  #id = createId();
  #until = 0;
  #store;
  #key;
  #print;
  #lasts;
  #now;

  constructor({
    key,
    now,
    print,
    store,
    timeout,
  }: {
    key: string;
    now: () => number;
    print: string;
    store: Store;
    timeout: number;
  }) {
    this.#store = store;
    this.#key = key;
    this.#print = print;
    this.#lasts = timeout + SPARE;
    this.#now = now;
  }

  async take(): Promise<Taken> {
    const start = this.#now();

    const taken = await this.#store.take({
      key: this.#key,
      input: this.#print,
      lease: this.#id,
      lasts: this.#lasts,
    });

    if (taken.status === "mine") {
      this.#until = start + this.#lasts;
    }

    return taken;
  }

  /** Whether there is enough time left for one more attempt. If not, it is taken again, and somebody else may have it by then. */
  claim = async (): Promise<Running | null> => {
    if (this.#until - this.#now() >= this.#lasts - SPARE / 2) {
      return null;
    }

    const taken = await this.take();

    if (taken.status === "mine") {
      return null;
    }

    if (taken.status === "running") {
      return taken;
    }

    // It is answered already, so whoever asks again gets it at once.
    return { status: "running", until: new Date(this.#now()) };
  };

  keep(answer: { value: unknown; model: string }) {
    return this.#store.keep({ key: this.#key, lease: this.#id, ...answer });
  }

  drop(lease = this.#id) {
    return this.#store.drop({ key: this.#key, lease });
  }
}
