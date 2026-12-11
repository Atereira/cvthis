import { describe, expect, it } from "vitest";
import { redact } from "../../src/ai/redact.ts";

describe("redact", () => {
  it("hides emails", () => {
    expect(redact("Contact jane.doe+jobs@example.co.uk today")).toBe("Contact [email] today");
  });

  it("hides links, including bare LinkedIn and GitHub profiles", () => {
    expect(redact("Apply at https://example.com/jobs?id=1 now")).toBe("Apply at [link] now");
    expect(redact("See www.example.com")).toBe("See [link]");
    expect(redact("linkedin.com/in/jane-doe and github.com/jane")).toBe("[link] and [link]");
  });

  it("hides phone numbers in common formats", () => {
    expect(redact("Call +359 888 123 456")).toBe("Call [phone]");
    expect(redact("Call (555) 123-4567")).toBe("Call [phone]");
    expect(redact("Call +359888123456")).toBe("Call [phone]");
  });

  it("keeps years, dates and salaries", () => {
    expect(redact("Sep 2024 – Present, 2016 - 2020")).toBe("Sep 2024 – Present, 2016 - 2020");
    expect(redact("Salary 80000 - 120000 EUR")).toBe("Salary 80000 - 120000 EUR");
    expect(redact("Released 2024.01.15")).toBe("Released 2024.01.15");
    expect(redact("2,500+ companies, 10+ million chats")).toBe("2,500+ companies, 10+ million chats");
  });

  it("keeps skills that look like domains", () => {
    expect(redact("Node.js/Express API, Next.js")).toBe("Node.js/Express API, Next.js");
  });
});
