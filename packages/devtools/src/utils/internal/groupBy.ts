/** Lists of what has the same name, in the order in which the names came. */
export const groupBy = <Value>(
  values: Value[],
  toName: (value: Value) => string,
) => {
  const groups = new Map<string, Value[]>();

  for (const value of values) {
    const name = toName(value);

    groups.set(name, [...(groups.get(name) ?? []), value]);
  }

  return [...groups];
};
