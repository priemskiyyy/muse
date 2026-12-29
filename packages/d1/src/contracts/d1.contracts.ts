import type { D1Database } from "@cloudflare/workers-types";
import type { LastingStore } from "@priemskiyyy/muse";
import { d1, schema } from "src/index";

declare const env: { DB: D1Database };

// What Cloudflare gives a worker is what it takes.
export const store: LastingStore = d1({ db: env.DB });
export const gone: Promise<number> = store.forget(new Date());
export const migration: string = schema;

// @ts-expect-error The name of a binding is no database.
d1({ db: "DB" });

// @ts-expect-error It needs a database.
d1({});
