import { MuseError } from "src/utils/MuseError";

const isPlain = (value: object) => {
  const prototype: unknown = Object.getPrototypeOf(value);

  // Another realm, such as the one of `fetch` in a test with Jest, has an `Object.prototype` of its own.
  return prototype === null || Object.getPrototypeOf(prototype) === null;
};

const readJson = (value: object) => {
  if ("toJSON" in value && typeof value.toJSON === "function") {
    const json: unknown = Reflect.apply(value.toJSON, value, []);

    return { value: json };
  }

  return null;
};

/** One text for everything that is the same, in whatever order somebody wrote the fields. */
export const toCanonical = (value: unknown): string => {
  if (typeof value === "bigint") {
    return `${value}n`;
  }

  if (typeof value === "number") {
    // JSON would write `null` for `NaN`.
    return `${value}`;
  }

  if (typeof value !== "object" || value === null) {
    return JSON.stringify(value) ?? "undefined";
  }

  if (Array.isArray(value)) {
    return `[${value.map((one: unknown) => toCanonical(one)).join()}]`;
  }

  const json = readJson(value);

  if (json !== null) {
    return toCanonical(json.value);
  }

  if (!isPlain(value)) {
    // Two maps would look the same, and the second question would get the answer to the first.
    throw new MuseError(
      "bad input",
      `with \`for\`, an input is compared with the last one, and a ${value.constructor.name} cannot be. Give plain values.`,
    );
  }

  const own: { [key: string]: unknown } = { ...value };

  const fields = Object.entries(own).flatMap(([key, one]) => {
    // JSON leaves them out, too.
    if (one === undefined) {
      return [];
    }

    return [`${JSON.stringify(key)}:${toCanonical(one)}`];
  });

  return `{${fields.sort().join()}}`;
};
