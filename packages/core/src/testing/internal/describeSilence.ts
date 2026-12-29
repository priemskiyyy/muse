import type { Diagnostic } from "src/types/Diagnostic";
import type { TooExpensive } from "src/types/TooExpensive";

const REASONS: { [Because in TooExpensive]: string } = {
  most: "one answer may cost more than its `most`. Allow more, or lower `maxTokens`",
  budget:
    "one answer may cost more than the budget has. Give your function a larger one",
  "no price":
    "there is a limit, and nobody knows what it costs. Give the model a `price`",
};

/** Says why no model was asked. A test that asked nobody shows nothing, and looks fine. */
export const describeSilence = (diagnostics: Diagnostic[]) => {
  const [first] = diagnostics;

  // Often its function has a `Muse` of its own, and that one would ask real models.
  if (first === undefined) {
    return "it asked nobody. Your function has to ask the `muse` that `run` gives it.";
  }

  const { attempts, prompt, status } = first;
  const dear = attempts.find((one) => one.status === "too expensive");

  if (dear === undefined) {
    return `no model was asked, because "${prompt}" was \`${status}\` before.`;
  }

  return `no model was asked for "${prompt}", because ${REASONS[dear.because]}.`;
};
