import { describe, expect, it } from "vitest";
import { buildScoreMessage, toScoreResult } from "../../src/ai/prompt.ts";

describe("buildScoreMessage", () => {
  it("puts the CV and the job in separate tagged blocks", () => {
    const message = buildScoreMessage({
      cvText: "5 years of Node.js",
      job: { title: "Backend Engineer", company: "Acme", description: "We use Node.js." },
    });

    expect(message).toBe(
      [
        "<cv>",
        "5 years of Node.js",
        "</cv>",
        "",
        "<job>",
        "Title: Backend Engineer",
        "Company: Acme",
        "",
        "We use Node.js.",
        "</job>",
      ].join("\n"),
    );
  });
});

describe("toScoreResult", () => {
  it("accepts a valid answer and trims it", () => {
    const result = toScoreResult({ score: 8, summary: "  Strong fit.  ", missing: [" AWS ", "", "Go"] });
    expect(result).toEqual({ score: 8, summary: "Strong fit.", missing: ["AWS", "Go"] });
  });

  it("rejects scores outside 1 to 10", () => {
    expect(() => toScoreResult({ score: 15, summary: "x", missing: [] })).toThrow();
    expect(() => toScoreResult({ score: 0, summary: "x", missing: [] })).toThrow();
  });

  it("rejects answers with missing fields", () => {
    expect(() => toScoreResult({ score: 7 })).toThrow();
  });

  it("caps the number of missing items", () => {
    const many = Array.from({ length: 20 }, (_, index) => `skill ${index}`);
    expect(toScoreResult({ score: 5, summary: "ok", missing: many }).missing).toHaveLength(10);
  });
});
