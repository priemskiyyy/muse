import type { Files } from "src/types/internal/Files";
import { parseTape } from "src/utils/internal/parseTape";
import { readFile } from "src/utils/internal/readFile";
import { TAPE } from "src/utils/internal/TAPE";

export const readTape = (files: Files) => readFile(files, TAPE, parseTape);
