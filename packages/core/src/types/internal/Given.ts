/** Whether an option may have been given. One that may be missing may be there, too. */
export type Given<Asked, Option extends PropertyKey> = Asked extends unknown
  ? Option extends keyof Asked
    ? [Asked[Option]] extends [undefined]
      ? false
      : true
    : false
  : never;
