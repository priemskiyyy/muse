import { statSync } from "node:fs";

export const isFile = (file: string | URL) =>
  statSync(file, { throwIfNoEntry: false })?.isFile() === true;
