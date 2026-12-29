/** Whether this can be money or tokens. `NaN` is not above any limit, so with it everything would be free. */
export const isAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;
