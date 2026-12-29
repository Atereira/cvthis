import { extractText } from "unpdf";
import { describe, expect, it } from "vitest";
import type { TailoredCv } from "../../src/ai/types.ts";
import { buildCvPdf } from "../../src/cv/pdf.ts";
import type { CvContact } from "../../src/cv/types.ts";

const contact: CvContact = {
  name: "Ivan Petrov",
  email: "ivan@example.com",
  location: "Sofia, Bulgaria",
  links: [{ label: "GitHub", url: "https://github.com/ivan" }],
};

const cv: TailoredCv = {
  headline: "Full-stack engineer, TypeScript and React",
  sections: [
    { title: "Summary", type: "summary", items: ["Builds web apps end to end."], entries: [] },
    {
      title: "Work Experience",
      type: "experience",
      items: [],
      entries: [
        {
          role: "Full-Stack Developer",
          company: "Acme Corp",
          period: "Jan 2024 – Present",
          bullets: ["Built the billing API in Node.js."],
        },
      ],
    },
    { title: "Technical Skills", type: "skills", items: ["Frontend: React, TypeScript"], entries: [] },
    { title: "Languages", type: "other", items: ["Bulgarian (native)"], entries: [] },
  ],
  changes: ["Led with the billing API."],
};

async function readPdfText(bytes: Uint8Array): Promise<string> {
  const extracted = await extractText(bytes, { mergePages: true });
  return extracted.text;
}

describe("buildCvPdf", () => {
  it("makes a real PDF file", async () => {
    const bytes = await buildCvPdf(cv, contact);
    const header = new TextDecoder().decode(bytes.slice(0, 5));

    expect(header).toBe("%PDF-");
  });

  it("is a text PDF that a CV reader can extract", async () => {
    const bytes = await buildCvPdf(cv, contact);
    const text = await readPdfText(bytes);

    expect(text).toContain("Ivan Petrov");
    expect(text).toContain("ivan@example.com");
    expect(text).toContain("Full-stack engineer, TypeScript and React");
    expect(text).toContain("Full-Stack Developer, Acme Corp");
    expect(text).toContain("Built the billing API in Node.js.");
    expect(text).toContain("React, TypeScript");
    expect(text).toContain("Bulgarian (native)");
  });

  it("keeps Bulgarian text readable", async () => {
    const bulgarianCv: TailoredCv = {
      headline: "Софтуерен инженер",
      sections: [{ title: "Умения", type: "skills", items: ["Езици: български, English"], entries: [] }],
      changes: [],
    };
    const bytes = await buildCvPdf(bulgarianCv, { ...contact, name: "Мария Петрова" });
    const text = await readPdfText(bytes);

    expect(text).toContain("Мария Петрова");
    expect(text).toContain("Софтуерен инженер");
    expect(text).toContain("УМЕНИЯ");
    expect(text).toContain("български, English");
  });

  it("keeps the sections in the given order", async () => {
    const bytes = await buildCvPdf(cv, contact);
    const text = await readPdfText(bytes);

    const experienceAt = text.indexOf("WORK EXPERIENCE");
    const skillsAt = text.indexOf("TECHNICAL SKILLS");
    const languagesAt = text.indexOf("LANGUAGES");

    expect(experienceAt).toBeGreaterThan(-1);
    expect(experienceAt).toBeLessThan(skillsAt);
    expect(skillsAt).toBeLessThan(languagesAt);
  });

  it("does not put the AI's change notes into the CV", async () => {
    const bytes = await buildCvPdf(cv, contact);
    const text = await readPdfText(bytes);

    expect(text).not.toContain("Led with the billing API.");
  });
});
