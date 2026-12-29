/**
 * The tables of Muse, the kept answers and what every prompt has cost, one statement on each line, as `db.exec` wants them. Put it into a migration of yours. To run it again does nothing.
 *
 * @example
 * ```ts
 * await env.DB.exec(schema);
 * ```
 */
export const schema = `create table if not exists muse_answers (key text primary key, input text not null, lease text not null, until integer not null, model text, value text) without rowid;
create index if not exists muse_answers_until on muse_answers (until);
create table if not exists muse_costs (day text not null, prompt text not null, model text not null, attempts integer not null, micro integer not null, unknown integer not null, primary key (day, prompt, model)) without rowid;
`;
