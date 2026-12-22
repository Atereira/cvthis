import { deleteOldJobs } from "./cleanup.ts";
import { fetchAllJobs } from "./fetch-all.ts";
import { scoreSuggestions } from "../matching/score.ts";
import { suggestJobs } from "../matching/suggest.ts";
import { log } from "../utils/helpers.ts";

export async function runDailyJob(): Promise<void> {
  const sourceReports = await fetchAllJobs();

  for (const report of sourceReports) {
    if (report.error) {
      log("error", "source_failed", { source: report.source, error: report.error });
      continue;
    }

    log("info", "source_done", {
      source: report.source,
      fetched: report.fetched,
      saved: report.saved,
      duplicates: report.duplicates,
      ignored: report.ignored,
      skipped: report.skipped.length,
    });

    if (report.stoppedEarly) {
      log("warn", "source_stopped_early", { source: report.source, ...report.stoppedEarly });
    }

    for (const skippedJob of report.skipped) {
      log("warn", "job_skipped", { source: report.source, ...skippedJob });
    }
  }

  const deleted = await deleteOldJobs();
  log("info", "cleanup_done", { deleted });

  const suggestionReports = await suggestJobs();

  for (const report of suggestionReports) {
    log("info", "suggestions_done", report);
  }

  const scoreReports = await scoreSuggestions();

  for (const report of scoreReports) {
    log("info", "scoring_done", report);
  }
}
