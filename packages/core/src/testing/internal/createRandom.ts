const PRIME = 2_147_483_647;
const STEP = 48_271;

/** Numbers from 0 up to 1 that look like chance, and are the same for the same seed. */
export const createRandom = (seed: number) => {
  // Zero would stay zero.
  let state = (Math.abs(Math.trunc(seed)) % (PRIME - 1)) + 1;

  const next = () => {
    state = (state * STEP) % PRIME;

    return (state - 1) / PRIME;
  };

  // The first numbers of seeds that are neighbours lie next to each other.
  next();
  next();
  next();

  const pick = <Item>(list: Item[]) => {
    const item = list[Math.floor(next() * list.length)];

    if (item === undefined) {
      throw new RangeError("Nothing can be picked from an empty list.");
    }

    return item;
  };

  return { next, pick };
};
