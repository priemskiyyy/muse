import { MOON } from "src/laws/MOON.fixture";
import type { Duration } from "src/types/Duration";
import type { Failure } from "src/types/Failure";
import type { MockModel } from "src/types/MockModel";

/** Tells a model what to do for each question that will come. */
export const direct = (
  model: MockModel,
  acts: { how: Failure | "good"; after: Duration }[],
) => {
  for (const { after, how } of acts) {
    if (how === "good") {
      model.say(MOON, { after });
    } else {
      model.fail(how, { after });
    }
  }
};
