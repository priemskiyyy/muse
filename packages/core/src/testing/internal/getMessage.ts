export const getMessage = (error: unknown) => {
  if (error instanceof Error) {
    return error.message;
  }

  return `${error}`;
};
