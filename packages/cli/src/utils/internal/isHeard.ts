import type { Diagnostic } from "@priemskiyyy/muse";

const IS_HEARD: { [Status in Diagnostic["status"]]: boolean } = {
  done: true,
  invalid: true,
  refused: true,
  "cut off": true,
  unavailable: false,
  "too expensive": false,
  running: false,
  stopped: false,
  failed: false,
};

const HEARD = new Map<string, boolean>(Object.entries(IS_HEARD));

/** Whether a model has answered something. Only that is on a tape, and only that says something about a prompt. */
export const isHeard = (status: string) => HEARD.get(status) === true;
