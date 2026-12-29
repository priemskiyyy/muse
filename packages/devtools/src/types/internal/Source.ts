import type { Diagnostic } from "@priemskiyyy/muse";
import type { Line } from "src/types/internal/Line";

export type Source = {
  get: () => { list: Diagnostic[]; line: Line };
  subscribe: (listener: () => void) => () => void;
};
