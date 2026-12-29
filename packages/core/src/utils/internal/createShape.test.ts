import { createShape } from "src/utils/internal/createShape";
import { expect, test } from "vitest";
import { z } from "zod";

test("an object is closed, without the line that names the draft", () => {
  const { json, unwrap } = createShape(z.object({ title: z.string() }));

  expect(json).toEqual({
    type: "object",
    properties: { title: { type: "string" } },
    required: ["title"],
    additionalProperties: false,
  });
  expect(unwrap({ title: "Moon" })).toEqual({ title: "Moon" });
});

test("whatever is no object goes into one, and comes out again", () => {
  const { json, unwrap } = createShape(z.array(z.string()));

  expect(json).toEqual({
    type: "object",
    properties: { value: { type: "array", items: { type: "string" } } },
    required: ["value"],
    additionalProperties: false,
  });
  expect(unwrap({ value: ["a"] })).toEqual(["a"]);
  expect(unwrap(["a"])).toBeUndefined();
});

test("a schema that calls its definitions by either name keeps them at the root", () => {
  const { json } = createShape({
    "~standard": {
      version: 1,
      vendor: "test",
      validate: (value) => ({ value }),
      jsonSchema: {
        input: () => ({
          anyOf: [{ $ref: "#/definitions/a" }, { $ref: "#" }],
          definitions: { a: { type: "string" } },
          $defs: { b: { $ref: "#" } },
        }),
      },
    },
  });

  expect(json).toMatchObject({
    properties: {
      value: {
        anyOf: [{ $ref: "#/definitions/a" }, { $ref: "#/properties/value" }],
      },
    },
    definitions: { a: { type: "string" } },
    $defs: { b: { $ref: "#/properties/value" } },
  });
});

test("a reference still points to what it meant", () => {
  type Tree = { name: string; children: Tree[] };

  const tree: z.ZodType<Tree, Tree> = z.lazy(() =>
    z.object({ name: z.string(), children: z.array(tree) }),
  );

  const { json } = createShape(z.array(tree));
  const text = JSON.stringify(json);

  for (const [, path = ""] of text.matchAll(/"\$ref":"#\/([^"]*)"/g)) {
    expect(json).toHaveProperty(path.split("/"));
  }

  expect(text).toContain("$ref");
});

test("a definition that means all of it means the value, and not the object around it", () => {
  type Rule = string | Group;
  type Group = { next: Group | null; rule: Rule };

  const rule: z.ZodType<Rule, Rule> = z.lazy(() =>
    z.union([z.string(), group]),
  );

  const group: z.ZodType<Group, Group> = z.lazy(() =>
    z.object({ next: group.nullable(), rule }),
  );

  const { json } = createShape(rule);

  expect(JSON.stringify(json)).not.toContain('"$ref":"#"');
  expect(json).toMatchObject({
    definitions: {
      __schema0: { properties: { rule: { $ref: "#/properties/value" } } },
    },
  });
});
