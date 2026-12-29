import type { Duration } from "src/types/Duration";
import { SOON } from "src/utils/internal/SOON";

/** Nobody waits longer than that for a model, whatever it says. */
const DAY = 86_400;

const readSeconds = (header: string) => {
  const seconds = Number(header);

  if (Number.isFinite(seconds)) {
    return seconds;
  }

  // The other way to write it, such as `Wed, 21 Oct 2026 07:28:00 GMT`.
  return (Date.parse(header) - Date.now()) / 1_000;
};

export const readRetryAfter = (header: string | null | undefined): Duration => {
  if (typeof header !== "string" || header.trim() === "") {
    return SOON;
  }

  const seconds = readSeconds(header);

  if (Number.isNaN(seconds)) {
    return SOON;
  }

  return `${Math.ceil(Math.min(DAY, Math.max(0, seconds)))}s`;
};
