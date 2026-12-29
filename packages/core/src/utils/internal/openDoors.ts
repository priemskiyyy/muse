type Rest = [input: unknown, options?: { signal?: AbortSignal }];

/** A function for whatever name somebody asks for. The types know which ones there are, and nothing of the server is in the browser. */
export const openDoors = (door: (prompt: string, ...rest: Rest) => unknown) => {
  // The same function every time, so that a screen can depend on it.
  const doors = new Map<string, (...rest: Rest) => unknown>();

  return new Proxy(
    {},
    {
      get: (_, name) => {
        // JavaScript looks for these two when somebody awaits or prints it, and that is no question.
        if (typeof name === "symbol" || name === "then" || name === "toJSON") {
          return undefined;
        }

        const known = doors.get(name);

        if (known !== undefined) {
          return known;
        }

        const own = (...rest: Rest) => door(name, ...rest);

        doors.set(name, own);

        return own;
      },
    },
  );
};
