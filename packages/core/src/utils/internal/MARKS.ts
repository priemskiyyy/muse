import { countBytes } from "src/utils/internal/countBytes";
import { markUntrusted } from "src/utils/internal/markUntrusted";

/** How long the marks around a text of somebody else are, without the text. */
export const MARKS = countBytes(markUntrusted(""));
