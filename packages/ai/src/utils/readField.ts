export const readField = (from: unknown, name: string): unknown => {
  if (typeof from !== "object" || from === null) {
    return undefined;
  }

  return Reflect.get(from, name);
};
