import { createElement } from "src/utils/internal/createElement";

/** A table of texts. The first cell of a row names it, and a column with nothing in it is left out. */
export const createTable = (
  label: string,
  { columns, rows }: { columns: string[]; rows: string[][] },
) => {
  const isFull = (_: string, index: number) =>
    rows.some((row) => row[index] !== "");

  const names = columns.filter(isFull);

  const table = createElement(
    "table",
    "",
    createElement(
      "thead",
      "",
      createElement(
        "tr",
        "",
        ...names.map((column) => {
          const cell = createElement("th", "", column);

          cell.scope = "col";

          return cell;
        }),
      ),
    ),
    createElement(
      "tbody",
      "",
      ...rows.map((row) => {
        const [name = "", ...cells] = row.filter(isFull);
        const head = createElement("th", "", name);

        head.scope = "row";

        return createElement(
          "tr",
          "",
          head,
          ...cells.map((cell) => createElement("td", "", cell)),
        );
      }),
    ),
  );

  table.setAttribute("aria-label", label);

  return table;
};
