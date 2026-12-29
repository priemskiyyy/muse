import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";

setFlagsFromString("--expose_gc");

/** Node tidies up its memory, as it does by itself at any moment. */
export const tidy = () => {
  runInNewContext("gc()");
};
