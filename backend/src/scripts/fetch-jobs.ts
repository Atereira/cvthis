import { closeDb } from "../db/client.ts";
import { runDailyJob } from "../jobs/daily.ts";

await runDailyJob();
await closeDb();
