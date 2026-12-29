import type { ModelOptions } from "src/types/ModelOptions";

const isOptions = (value: unknown): value is ModelOptions =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Puts the limit into the options that the adapter always has. TanStack AI does that, too, but only one level deep, so a nested limit would throw away what stands beside it. */
export const withDefaults = (
  defaults: unknown,
  options: ModelOptions,
): ModelOptions => {
  if (!isOptions(defaults)) {
    return options;
  }

  const entries = Object.entries(options).map(
    ([name, value]): [string, unknown] => {
      if (!isOptions(value)) {
        return [name, value];
      }

      return [name, withDefaults(defaults[name], value)];
    },
  );

  return { ...defaults, ...Object.fromEntries(entries) };
};
