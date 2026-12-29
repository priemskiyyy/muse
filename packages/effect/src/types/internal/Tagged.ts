/** An answer as an error of Effect, with a `_tag` in the place of its `status`. */
export type Tagged<Given> = Given extends unknown
  ? {
      [
        Field in keyof Given as Field extends "status" ? "_tag" : Field
      ]: Given[Field];
    }
  : never;
