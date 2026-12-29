import {
  existsSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import type { Files } from "src/types/internal/Files";

const read = (file: string) => {
  if (!existsSync(file)) {
    return null;
  }

  const value: unknown = JSON.parse(readFileSync(file, "utf8"));

  return value;
};

/** Whoever stops in the middle, or has no room left on the disk, leaves the old file as it was. */
const replace = (file: string, value: unknown) => {
  const draft = `${file}.${process.pid}.draft`;

  try {
    writeFileSync(draft, `${JSON.stringify(value, null, 2)}\n`);
    renameSync(draft, file);
  } finally {
    rmSync(draft, { force: true });
  }
};

/** JSON files in this folder. */
export const createFiles = (folder: string): Files => ({
  read: (name) => read(path.join(folder, name)),
  update: (name, change) => {
    const file = path.join(folder, name);
    const value = change(read(file));

    replace(file, value);

    return value;
  },
});
