import { deleteOldJobs } from "../jobs/cleanup.ts";
import { fetchAllJobs } from "../jobs/fetch-all.ts";
import { closeDb } from "../db/client.ts";
import { log } from "../utils/helpers.ts";

const reports = await fetchAllJobs();

for (const r of reports) {
  if (r.error) {
    log("error", "source_failed", { source: r.source, error: r.error });
    continue;
  }
  log("info", "source_done", {
    source: r.source,
    fetched: r.fetched,
    saved: r.saved,
    duplicates: r.duplicates,
    ignored: r.ignored,
    skipped: r.skipped.length,
  });
  if (r.stoppedEarly) log("warn", "source_stopped_early", { source: r.source, ...r.stoppedEarly });
  for (const s of r.skipped) log("warn", "job_skipped", { source: r.source, ...s });
}

log("info", "cleanup_done", { deleted: await deleteOldJobs() });

await closeDb();
