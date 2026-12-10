import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema.ts";

const url = process.env.DATABASE_URL_APP;
if (!url) throw new Error("DATABASE_URL_APP is missing. Copy .env.example to .env and fill it in.");

const client = postgres(url, { prepare: false });

export const db = drizzle(client, { schema });

export const closeDb = () => client.end();
