/** `38 good, 1 refused, 1 cut off`, from the statuses of all answers. */
export const sumUp = (statuses: string[]) => {
  const good = statuses.filter((status) => status === "done").length;
  const others = new Map<string, number>();

  // In one order, whoever was faster this time.
  for (const status of [...statuses].sort()) {
    if (status !== "done") {
      others.set(status, (others.get(status) ?? 0) + 1);
    }
  }

  return [
    `${good} good`,
    ...Array.from(others, ([status, count]) => `${count} ${status}`),
  ].join(", ");
};
