/** The same names, with something else under each of them. */
export const mapFields = <Before, After>(
  fields: { [name: string]: Before },
  change: (value: Before) => After,
): { [name: string]: After } =>
  Object.fromEntries(
    Object.entries(fields).map(([name, value]) => [name, change(value)]),
  );
