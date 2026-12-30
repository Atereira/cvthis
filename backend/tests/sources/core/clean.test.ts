import { describe, expect, it } from "vitest";
import {
  canApplyFrom,
  cleanCurrency,
  cleanDate,
  cleanSalary,
  cleanText,
  cleanUnixDate,
  htmlToPlainText,
  safeUrl,
} from "../../../src/sources/core/clean.ts";

describe("safeUrl", () => {
  it("keeps https links", () => {
    expect(safeUrl("https://jobicy.com/jobs/1")).toBe("https://jobicy.com/jobs/1");
  });

  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    " javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "http://example.com",
    "not a url",
    "",
  ])("rejects %j", (value) => {
    expect(safeUrl(value)).toBeNull();
  });

  it("rejects non-strings", () => {
    expect(safeUrl(undefined)).toBeNull();
    expect(safeUrl(123)).toBeNull();
  });
});

describe("cleanText", () => {
  it("decodes HTML entities", () => {
    expect(cleanText("Mom&#8217;s Meals", 200)).toBe("Mom’s Meals");
    expect(cleanText("hims &#038; hers", 200)).toBe("hims & hers");
  });

  it("removes tags and scripts", () => {
    expect(cleanText("Dev <script>alert(1)</script>Ops", 200)).toBe("Dev Ops");
  });

  it("tidies whitespace", () => {
    expect(cleanText("  Senior \n\t Engineer  ", 200)).toBe("Senior Engineer");
  });

  it("caps the length", () => {
    expect(cleanText("x".repeat(5000), 300)).toHaveLength(300);
  });

  it("returns null for empty or non-text", () => {
    expect(cleanText("   ", 200)).toBeNull();
    expect(cleanText(null, 200)).toBeNull();
    expect(cleanText(42, 200)).toBeNull();
  });
});

describe("htmlToPlainText", () => {
  it("turns HTML into readable text without links or images", () => {
    const text = htmlToPlainText(
      '<h3>About</h3><p>We use <a href="https://x.com">React</a>.</p><img src="a.png"><ul><li>TypeScript</li></ul>',
      1000,
    );
    expect(text).toContain("React");
    expect(text).toContain("TypeScript");
    expect(text).not.toMatch(/<|https:\/\/x\.com|a\.png/);
  });

  it("caps the length", () => {
    expect(htmlToPlainText(`<p>${"x".repeat(5000)}</p>`, 100)).toHaveLength(100);
  });
});

describe("cleanSalary", () => {
  it("keeps sensible numbers, including text with commas", () => {
    expect(cleanSalary("80,000", 125000)).toEqual({ salaryMin: 80000, salaryMax: 125000 });
  });

  it("drops both when min is bigger than max", () => {
    expect(cleanSalary(200, 100)).toEqual({ salaryMin: null, salaryMax: null });
  });

  it("drops junk, zero, negative and absurd values", () => {
    expect(cleanSalary(-5, "abc")).toEqual({ salaryMin: null, salaryMax: null });
    expect(cleanSalary(0, 999_999_999)).toEqual({ salaryMin: null, salaryMax: null });
  });

  it("allows only one side", () => {
    expect(cleanSalary(undefined, 90000)).toEqual({ salaryMin: null, salaryMax: 90000 });
  });
});

describe("cleanCurrency", () => {
  it("accepts 3-letter codes, uppercased", () => {
    expect(cleanCurrency("usd")).toBe("USD");
  });

  it("rejects anything else", () => {
    expect(cleanCurrency("dollars")).toBeNull();
    expect(cleanCurrency(undefined)).toBeNull();
  });
});

describe("cleanDate", () => {
  it("returns a standard ISO date", () => {
    expect(cleanDate("2026-12-10T07:50:19+00:00")).toBe("2026-12-10T07:50:19.000Z");
  });

  it("rejects invalid dates", () => {
    expect(cleanDate("not a date")).toBeNull();
    expect(cleanDate(undefined)).toBeNull();
  });
});

describe("cleanUnixDate", () => {
  it("turns Unix seconds into an ISO date", () => {
    expect(cleanUnixDate(1796908129)).toBe("2026-12-10T13:08:49.000Z");
  });

  it("rejects junk", () => {
    expect(cleanUnixDate(0)).toBeNull();
    expect(cleanUnixDate(-1)).toBeNull();
    expect(cleanUnixDate("1796908129")).toBeNull();
    expect(cleanUnixDate(null)).toBeNull();
  });

  it("rejects milliseconds and absurdly big numbers", () => {
    expect(cleanUnixDate(1796908129000)).toBeNull();
    expect(cleanUnixDate(1e20)).toBeNull();
  });
});

describe("canApplyFrom", () => {
  it.each([
    [["Bulgaria"]],
    [["Germany", "Bulgaria", "Poland"]],
    [["Europe"]],
    [["EMEA"]],
    [["Anywhere"]],
    [[" bulgaria "]],
    [[]],
    [[""]],
  ])("allows %j", (places) => {
    expect(canApplyFrom(places)).toBe(true);
  });

  it.each([[["USA"]], [["UK", "Canada"]], [["South Africa"]], [["LATAM"]], [["Eastern Bulgaria"]]])(
    "rejects %j",
    (places) => {
      expect(canApplyFrom(places)).toBe(false);
    },
  );
});
