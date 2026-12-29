/**
 * The tables of Muse: the kept answers, and what every prompt has cost. Run it once, as a migration of yours. To run it again does nothing.
 *
 * @example
 * ```ts
 * await sql.unsafe(schema);
 * ```
 */
export const schema = `create table if not exists muse_answers (
  key text primary key,
  input text not null,
  lease text not null,
  until timestamptz not null,
  model text,
  value json
);

create index if not exists muse_answers_until on muse_answers (until);

create table if not exists muse_costs (
  day date not null,
  prompt text not null,
  model text not null,
  attempts bigint not null,
  micro bigint not null,
  unknown bigint not null,
  primary key (day, prompt, model)
);
`;
