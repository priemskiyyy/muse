// TS2339 only `done` has data
import { muse } from "../core.ts";

export const slip = (await muse.ask.fact({ topic: "space" })).data;
