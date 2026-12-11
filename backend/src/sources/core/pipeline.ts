import { z } from "zod";
import { sleep } from "../../utils/helpers.ts";
import type { FetchResult, JobSource, Keep, NewJob, Outcome, PageToken, Skip, SkipReason, SourceAdapter } from "./types.ts";

export const keep = (job: NewJob): Keep => ({ kind: "keep", job });

export const skip = (reason: SkipReason, detail?: string): Skip => ({ kind: "skip", reason, detail });

function processItem<Raw>(source: SourceAdapter<Raw>, item: unknown): Outcome {
  const parsed = source.schema.safeParse(item);
  if (!parsed.success) return { kind: "skip", reason: "INVALID_SHAPE", detail: z.prettifyError(parsed.error) };

  for (const filter of source.filters) {
    const ignored = filter(parsed.data);
    if (ignored) return ignored;
  }

  return source.toJob(parsed.data);
}

function record(result: FetchResult, outcome: Outcome, sourceJobId: string) {
  if (outcome.kind === "keep") result.jobs.push(outcome.job);
  else if (outcome.kind === "skip") result.skipped.push({ sourceJobId, reason: outcome.reason, detail: outcome.detail });
  else result.ignored[outcome.reason] = (result.ignored[outcome.reason] ?? 0) + 1;
}

const errorMessage = (err: unknown) => (err instanceof Error ? err.message : String(err));

export async function runSource<Raw>(source: SourceAdapter<Raw>): Promise<FetchResult> {
  const result: FetchResult = { jobs: [], skipped: [], ignored: {} };
  let token: PageToken;

  for (let page = 1; ; page++) {
    if (page > source.maxPages) {
      return { ...result, stoppedEarly: { reason: "PAGE_CAP_REACHED", detail: `${source.maxPages} pages` } };
    }
    if (page > 1) await sleep(source.pauseMs);

    let current;
    try {
      current = await source.fetchPage(token);
    } catch (err) {
      if (page === 1) throw err;
      return { ...result, stoppedEarly: { reason: "PAGE_FAILED", detail: `page ${page}: ${errorMessage(err)}` } };
    }

    let wholePageIsStop = current.items.length > 0;
    for (const item of current.items) {
      const outcome = processItem(source, item);
      record(result, outcome, source.idOf(item));
      if (!(outcome.kind === "ignore" && outcome.reason === source.stopWhenWholePageIs)) wholePageIsStop = false;
    }

    if (current.items.length === 0 || current.next === null) break;
    if (source.stopWhenWholePageIs && wholePageIsStop) break;
    token = current.next;
  }

  return result;
}

export const defineSource = <Raw>(source: SourceAdapter<Raw>): JobSource => ({
  name: source.name,
  fetchJobs: () => runSource(source),
});
