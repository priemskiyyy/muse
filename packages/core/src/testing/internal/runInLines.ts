/**
 * Does the work for all items, some of them at a time, and gives the results in the order of the items.
 *
 * After one that throws nothing new begins, because each of them may cost money.
 */
export const runInLines = async <Item, Result>(
  items: Item[],
  lines: number,
  work: (item: Item) => Promise<Result>,
) => {
  const results: Result[] = [];
  const queue = [...items.entries()];

  const run = async () => {
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
      const [index, item] = next;

      try {
        results[index] = await work(item);
      } catch (error) {
        queue.length = 0;

        throw error;
      }
    }
  };

  const ends = await Promise.allSettled(Array.from({ length: lines }, run));

  for (const end of ends) {
    if (end.status === "rejected") {
      throw end.reason;
    }
  }

  return results;
};
