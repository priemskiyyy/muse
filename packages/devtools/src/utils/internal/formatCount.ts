/** `1 question` and `2 questions`. */
export const formatCount = (count: number, name: string) => {
  if (count === 1) {
    return `1 ${name}`;
  }

  return `${count} ${name}s`;
};
