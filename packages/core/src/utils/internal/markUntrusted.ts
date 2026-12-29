/** Also with spaces and signs in it, because a model reads over those. Only so many, or a text of nothing but `<` would take minutes. */
const MARK = /<(?=[^a-z]{0,20}untrusted)/gi;

/** Text of somebody else, between marks that it cannot close itself. Or it could go on as if it were yours. */
export const markUntrusted = (text: string) =>
  `<untrusted>\n${text.replace(MARK, "&lt;")}\n</untrusted>`;
