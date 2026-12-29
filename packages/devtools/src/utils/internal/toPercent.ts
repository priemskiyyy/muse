export const toPercent = (part: number, all: number) =>
  `${Math.round((part / all) * 100)}%`;
