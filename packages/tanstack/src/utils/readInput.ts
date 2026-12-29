/** What a model wrote for a tool. A text that is no JSON stays one, and then Muse tells the model. */
export const readInput = (text: string): unknown => {
  try {
    const input: unknown = JSON.parse(text);

    return input;
  } catch {
    return text;
  }
};
