import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { env } from "../env.ts";
import * as schema from "./schema.ts";

const client = postgres(env.DATABASE_URL_APP, { prepare: false });

export const db = drizzle(client, { schema });

export const closeDb = () => client.end();
