/** Lines with two spaces between their columns. Nothing stands behind the last one. */
export const alignColumns = (rows: string[][]) =>
  rows.map((row) =>
    row
      .map((cell, column) => {
        const widths = rows.flatMap((other) =>
          other.slice(column, column + 1).map(({ length }) => length),
        );

        return cell.padEnd(Math.max(...widths));
      })
      .join("  ")
      .trimEnd(),
  );
