import { describe, expect, it } from "vitest";
import { z } from "zod";
import { inCategories } from "../../../src/sources/core/filters.ts";
import { keep, runSource, skip } from "../../../src/sources/core/pipeline.ts";
import type { Page, PageToken, SourceAdapter } from "../../../src/sources/core/types.ts";

const fakeJob = z.object({ id: z.string(), title: z.string(), category: z.string() });
type FakeJob = z.infer<typeof fakeJob>;

function fakeSource(pages: unknown[][], overrides: Partial<SourceAdapter<FakeJob>> = {}): SourceAdapter<FakeJob> {
  return {
    name: "jobicy",
    maxPages: 10,
    pauseMs: 0,
    async fetchPage(token: PageToken): Promise<Page> {
      const index = typeof token === "number" ? token : 0;
      return { items: pages[index] ?? [], next: index + 1 < pages.length ? index + 1 : null };
    },
    schema: fakeJob,
    idOf: (item) => String((item as { id?: unknown }).id),
    filters: [inCategories(["Developer"], (job) => [job.category])],
    toJob: (job) =>
      job.title.trim()
        ? keep({ source: "jobicy", sourceJobId: job.id, title: job.title, company: "Acme", url: "https://acme.com" })
        : skip("MISSING_TITLE"),
    ...overrides,
  };
}

describe("runSource", () => {
  it("sends every job through the layers and counts each outcome", async () => {
    const result = await runSource(
      fakeSource([
        [
          { id: "1", title: "Frontend Dev", category: "Developer" },
          { id: "2", title: "Sales Rep", category: "Sales" },
        ],
        [
          { id: "3", title: " ", category: "Developer" },
          { id: "4", title: 42, category: "Developer" },
        ],
      ]),
    );

    expect(result.jobs.map((job) => job.sourceJobId)).toEqual(["1"]);
    expect(result.ignored).toEqual({ WRONG_CATEGORY: 1 });
    expect(result.skipped.map((skipped) => [skipped.sourceJobId, skipped.reason])).toEqual([
      ["3", "MISSING_TITLE"],
      ["4", "INVALID_SHAPE"],
    ]);
    expect(result.stoppedEarly).toBeUndefined();
  });

  it("skips a job that breaks the conversion and keeps the others", async () => {
    const source = fakeSource([
      [
        { id: "1", title: "Broken", category: "Developer" },
        { id: "2", title: "Dev", category: "Developer" },
      ],
    ]);
    const original = source.toJob;
    source.toJob = (job) => {
      if (job.title === "Broken") {
        throw new Error("strange data");
      }
      return original(job);
    };

    const result = await runSource(source);

    expect(result.jobs.map((job) => job.sourceJobId)).toEqual(["2"]);
    expect(result.skipped).toEqual([{ sourceJobId: "1", reason: "CONVERT_FAILED", detail: "strange data" }]);
  });

  it("stops at the page cap and keeps what it has", async () => {
    const page = [{ id: "x", title: "Dev", category: "Developer" }];
    const result = await runSource(fakeSource([page, page, page], { maxPages: 2 }));

    expect(result.jobs).toHaveLength(2);
    expect(result.stoppedEarly?.reason).toBe("PAGE_CAP_REACHED");
  });

  it("keeps earlier pages when a later page fails", async () => {
    const source = fakeSource([[{ id: "1", title: "Dev", category: "Developer" }], []]);
    const original = source.fetchPage;
    source.fetchPage = async (token) => {
      if (token === 1) {
        throw new Error("timeout");
      }
      return original(token);
    };

    const result = await runSource(source);

    expect(result.jobs).toHaveLength(1);
    expect(result.stoppedEarly).toEqual({ reason: "PAGE_FAILED", detail: "page 2: timeout" });
  });

  it("fails the whole source when the first page fails", async () => {
    const source = fakeSource([]);
    source.fetchPage = async () => {
      throw new Error("down");
    };

    await expect(runSource(source)).rejects.toThrow("down");
  });

  it("stops when a whole page is ignored for the stop reason", async () => {
    const result = await runSource(
      fakeSource(
        [
          [{ id: "1", title: "Dev", category: "Developer" }],
          [{ id: "2", title: "Dev", category: "Sales" }],
          [{ id: "3", title: "Dev", category: "Developer" }],
        ],
        { stopWhenWholePageIs: "WRONG_CATEGORY" },
      ),
    );

    expect(result.jobs.map((job) => job.sourceJobId)).toEqual(["1"]);
  });
});
