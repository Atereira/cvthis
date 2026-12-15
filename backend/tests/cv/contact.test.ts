import { describe, expect, it } from "vitest";
import { splitCvContact } from "../../src/cv/contact.ts";

const stackedHeaderCv = [
  "IVAN PETROV",
  "Sofia, Bulgaria | +359 888 123 456",
  "ivan.petrov@example.com",
  "linkedin.com/in/ivan-petrov",
  "Software engineer with 5+ years of experience building web applications.",
  "WORK EXPERIENCE",
  "Acme Corp Sep 2024 – Present",
].join("\n");

const oneLineHeaderCv = [
  "Ivan Petrov",
  "Plovdiv, Bulgaria | ivan.petrov@example.com | +359 888 123 456 | github.com/ivanp",
  "Full-stack software engineer | React, TypeScript, Node.js",
  "Full-stack software engineer with 5+ years building web applications.",
].join("\n");

describe("splitCvContact", () => {
  it("reads a header spread over several lines", () => {
    const result = splitCvContact(stackedHeaderCv);

    expect(result.contact).toEqual({
      name: "Ivan Petrov",
      location: "Sofia, Bulgaria",
      phone: "+359 888 123 456",
      email: "ivan.petrov@example.com",
      links: [{ label: "LinkedIn", url: "https://linkedin.com/in/ivan-petrov" }],
    });
  });

  it("keeps contact details out of the CV text and labels the location", () => {
    const result = splitCvContact(stackedHeaderCv);

    expect(result.cvText.split("\n")[0]).toBe("Location: Sofia, Bulgaria");
    expect(result.cvText).not.toContain("example.com");
    expect(result.cvText).not.toContain("+359");
    expect(result.cvText).not.toContain("IVAN PETROV");
    expect(result.cvText).toContain("WORK EXPERIENCE");
  });

  it("reads a one-line header and stops at the headline", () => {
    const result = splitCvContact(oneLineHeaderCv);

    expect(result.contact.location).toBe("Plovdiv, Bulgaria");
    expect(result.contact.email).toBe("ivan.petrov@example.com");
    expect(result.contact.links).toEqual([{ label: "GitHub", url: "https://github.com/ivanp" }]);
    expect(result.cvText).toContain("Full-stack software engineer | React, TypeScript, Node.js");
  });

  it("returns an empty name for an empty text", () => {
    const result = splitCvContact("   \n  ");

    expect(result.contact.name).toBe("");
    expect(result.cvText).toBe("");
  });
});
