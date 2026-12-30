import { z } from "zod";
import { errorMessage, sleep } from "../../utils/helpers.ts";
import type {
  FetchResult,
  JobSource,
  Keep,
  NewJob,
  Outcome,
  Page,
  PageToken,
  Skip,
  SkipReason,
  SourceAdapter,
} from "./types.ts";

export function keep(job: NewJob): Keep {
  return { kind: "keep", job };
}

export function skip(reason: SkipReason, detail?: string): Skip {
  return { kind: "skip", reason, detail };
}

export function readId(item: unknown, field: string): string {
  if (typeof item !== "object" || item === null) {
    return "?";
  }

  const value = (item as Record<string, unknown>)[field];
  if (value === undefined || value === null) {
    return "?";
  }
  return String(value);
}

function processItem<Raw>(source: SourceAdapter<Raw>, item: unknown): Outcome {
  const parsed = source.schema.safeParse(item);
  if (!parsed.success) {
    return skip("INVALID_SHAPE", z.prettifyError(parsed.error));
  }

  for (const filter of source.filters) {
    const ignored = filter(parsed.data);
    if (ignored) {
      return ignored;
    }
  }

  try {
    return source.toJob(parsed.data);
  } catch (error) {
    return skip("CONVERT_FAILED", errorMessage(error));
  }
}

function record(result: FetchResult, outcome: Outcome, sourceJobId: string) {
  if (outcome.kind === "keep") {
    result.jobs.push(outcome.job);
  } else if (outcome.kind === "skip") {
    result.skipped.push({ sourceJobId, reason: outcome.reason, detail: outcome.detail });
  } else {
    const countSoFar = result.ignored[outcome.reason] ?? 0;
    result.ignored[outcome.reason] = countSoFar + 1;
  }
}

export async function runSource<Raw>(source: SourceAdapter<Raw>): Promise<FetchResult> {
  const result: FetchResult = { jobs: [], skipped: [], ignored: {} };
  let token: PageToken;

  for (let page = 1; ; page++) {
    if (page > source.maxPages) {
      return {
        ...result,
        stoppedEarly: { reason: "PAGE_CAP_REACHED", detail: `${source.maxPages} pages` },
      };
    }

    if (page > 1) {
      await sleep(source.pauseMs);
    }

    let current: Page;
    try {
      current = await source.fetchPage(token);
    } catch (error) {
      if (page === 1) {
        throw error;
      }
      return {
        ...result,
        stoppedEarly: { reason: "PAGE_FAILED", detail: `page ${page}: ${errorMessage(error)}` },
      };
    }

    let wholePageIsStop = current.items.length > 0;

    for (const item of current.items) {
      const outcome = processItem(source, item);
      record(result, outcome, source.idOf(item));

      const isStopOutcome = outcome.kind === "ignore" && outcome.reason === source.stopWhenWholePageIs;
      if (!isStopOutcome) {
        wholePageIsStop = false;
      }
    }

    if (current.items.length === 0 || current.next === null) {
      break;
    }
    if (source.stopWhenWholePageIs && wholePageIsStop) {
      break;
    }

    token = current.next;
  }

  return result;
}

export function defineSource<Raw>(source: SourceAdapter<Raw>): JobSource {
  return {
    name: source.name,
    fetchJobs: () => runSource(source),
  };
}
