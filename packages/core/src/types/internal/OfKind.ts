/** Only the models of one kind. */
export type OfKind<All, Kind> = {
  [
    Name in keyof All as [Extract<All[Name], Kind>] extends [never]
      ? never
      : Name
  ]: All[Name];
};
