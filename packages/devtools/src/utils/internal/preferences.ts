/** What the panel remembers of the last time. A browser may forbid that. Then it works, and remembers nothing. */
export const preferences = {
  read: (name: string) => {
    try {
      return localStorage.getItem(`muse-devtools:${name}`);
    } catch {
      return null;
    }
  },
  write: (name: string, value: string) => {
    try {
      localStorage.setItem(`muse-devtools:${name}`, value);

      return true;
    } catch {
      return false;
    }
  },
};
