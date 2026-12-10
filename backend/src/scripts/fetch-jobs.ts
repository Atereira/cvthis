import { fetchAllJobs } from "../jobs/fetch-all.ts";
import { closeDb } from "../db/client.ts";

const reports = await fetchAllJobs();

for (const r of reports) {
  if (r.error) {
    console.error(`${r.source}: FAILED - ${r.error}`);
    continue;
  }
  console.log(
    `${r.source}: fetched ${r.fetched}, saved ${r.saved} new, ${r.duplicates} already saved, ${r.skipped.length} skipped`,
  );
  for (const s of r.skipped) console.log(`  skipped ${s.sourceJobId}: ${s.reason}`);
}

await closeDb();
