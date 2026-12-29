// TS2345|TS2741 a fact has a text
import { createTestMuse } from "@priemskiyyy/muse/testing";
import { muse } from "../core.ts";

export const slip = createTestMuse(muse).say.fact({ title: "Moon" });
