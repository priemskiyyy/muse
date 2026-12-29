import type { Attempt } from "src/types/Attempt";
import type { Bill } from "src/types/Bill";
import type { Cost } from "src/types/Cost";
import type { TooExpensive } from "src/types/TooExpensive";
import { addCosts } from "src/utils/internal/addCosts";
import { createFree } from "src/utils/internal/createFree";

const copy = (cost: Cost) => addCosts(createFree(), cost);

/** What a question has cost so far, and whether it may cost more. */
export class Tally {
  #most;
  #attempts: Attempt[] = [];
  #cost = createFree();
  #spent = 0;

  constructor(most: number | null) {
    this.#most = most;
  }

  /** Why the next attempt cannot be paid, or `null`. */
  refuse(worst: number | null): TooExpensive | null {
    if (this.#most === null) {
      return null;
    }

    if (worst === null) {
      return "no price";
    }

    if (this.#spent + worst > this.#most) {
      return "most";
    }

    return null;
  }

  /** `used` counts against the limit, in whole millionths of a dollar. */
  add(attempt: Attempt, used: number) {
    this.#attempts.push(attempt);
    this.#cost = addCosts(this.#cost, attempt.cost);
    this.#spent += used;
  }

  /** A model that took more than its price says is `too expensive`, too, and was asked all the same. */
  isAsked() {
    return this.#attempts.some(
      ({ cost, status }) => status !== "too expensive" || cost.usd !== 0,
    );
  }

  /** The number of the next attempt. */
  next() {
    return this.#attempts.length;
  }

  /** Another one every time. Whoever has the answer may write into it, and the diagnostics have to stay as they are. */
  bill(): Bill {
    return {
      cost: copy(this.#cost),
      attempts: this.#attempts.map((one) => ({ ...one, cost: copy(one.cost) })),
    };
  }
}
