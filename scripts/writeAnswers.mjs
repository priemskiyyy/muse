import ts from "typescript";

const LITERAL = /^(?:null|true|false|-?\d[\d.]*|"[^"]*"|[[{].*[\]}])$/;

const readAnswer = (comment) => {
  if (LITERAL.test(comment)) {
    return `.toEqual(${comment})`;
  }

  return null;
};

/**
 * A sample says behind a line what it gives: `ms("5s"); // 5000`. This makes a test of such a sample, and `null` of one that says nothing.
 *
 * @returns {{ code: string, count: number } | null}
 */
export const writeAnswers = (body, extension) => {
  const source = ts.createSourceFile(
    `sample.${extension}`,
    body,
    ts.ScriptTarget.ES2022,
    true,
  );

  let count = 0;

  const imports = [];
  const lines = [];

  for (const statement of source.statements) {
    const text = statement.getText(source);

    if (ts.isImportDeclaration(statement)) {
      imports.push(text);
      continue;
    }

    const [comment] =
      ts.getTrailingCommentRanges(body, statement.end)?.map(({ pos, end }) =>
        body
          .slice(pos, end)
          .replace(/^\/\/ ?/, "")
          .trim(),
      ) ?? [];

    if (!ts.isExpressionStatement(statement) || comment === undefined) {
      lines.push(text.replace(/^export /, ""));
      continue;
    }

    const expression = statement.expression.getText(source);
    const answer = readAnswer(comment);

    if (answer === null) {
      lines.push(text);
    } else {
      lines.push(`expect(await (${expression}))${answer};`);
      count += 1;
    }
  }

  if (count === 0) {
    return null;
  }

  return {
    count,
    code: [
      'import { expect, test } from "vitest";',
      ...imports,
      'test("says what it gives", async () => {',
      ...lines,
      "});",
      "",
    ].join("\n"),
  };
};
