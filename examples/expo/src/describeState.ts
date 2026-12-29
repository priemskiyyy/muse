import type { PromptName, PromptState } from "@priemskiyyy/muse-react";

type State = PromptState<PromptName>;

const WORDS: { [Status in State["status"]]: string } = {
  idle: "Nobody has asked yet",
  writing: "Writing",
  done: "Done",
  stopped: "Stopped",
  unavailable: "Nobody answers",
  running: "Somebody asks this right now",
  refused: "The model refused",
  "cut off": "The model was cut off",
  invalid: "The answer was wrong",
  "too expensive": "Too expensive",
  "bad input": "Nobody can ask this",
};

export const readText = (state: State) => {
  if (state.status === "writing") {
    return state.partial?.text ?? "";
  }

  if (state.status === "done") {
    return state.data.text;
  }

  return "";
};

/** What the screen says above the text, and what goes into the log. */
export const describeState = (state: State) => {
  const words = WORDS[state.status];

  if (state.status === "writing" || state.status === "done") {
    return `${words}, ${readText(state).length} characters`;
  }

  if ("again" in state) {
    return `${words}, again in ${state.again.in}`;
  }

  return words;
};
