import { closeDb } from "../db/client.ts";
import { scoreSuggestions } from "../matching/score.ts";
import { log } from "../utils/helpers.ts";

const scoreReports = await scoreSuggestions();

for (const report of scoreReports) {
  log("info", "scoring_done", report);
}

await closeDb();
