import { describe, expect, it } from "vitest";
import { checkTailoredCv } from "../../src/ai/check-tailored.ts";
import type { TailoredCv, TailoredExperience } from "../../src/ai/types.ts";

const originalCv = [
  "Software engineer with 5+ years of experience.",
  "Skills: TypeScript, Node.js, React, MongoDB",
  "Senior Developer at Acme Corp, 2021 - 2024",
].join("\n");

function cvWithSkills(skills: string[]): TailoredCv {
  return {
    headline: "Full-stack engineer",
    sections: [{ title: "Skills", type: "skills", items: skills, entries: [] }],
    changes: [],
  };
}

function cvWithExperience(entries: TailoredExperience[]): TailoredCv {
  return {
    headline: "Full-stack engineer",
    sections: [{ title: "Experience", type: "experience", items: [], entries }],
    changes: [],
  };
}

describe("checkTailoredCv", () => {
  it("keeps skills that are in the CV", () => {
    const result = checkTailoredCv(cvWithSkills(["React", "TypeScript"]), originalCv);

    expect(result.cv.sections[0]?.items).toEqual(["React", "TypeScript"]);
    expect(result.removed).toEqual([]);
  });

  it("keeps a skill written differently but known as the same (Node vs Node.js)", () => {
    const result = checkTailoredCv(cvWithSkills(["Node"]), originalCv);

    expect(result.cv.sections[0]?.items).toEqual(["Node"]);
  });

  it("removes invented skills and reports them", () => {
    const result = checkTailoredCv(cvWithSkills(["React", "Kubernetes"]), originalCv);

    expect(result.cv.sections[0]?.items).toEqual(["React"]);
    expect(result.removed).toEqual(["skill: Kubernetes"]);
  });

  it("does not mistake a longer word for the skill (Java in JavaScript)", () => {
    const cvText = "Skills: JavaScript, PostgreSQL, MongoDB, Django";

    const result = checkTailoredCv(cvWithSkills(["JavaScript, Java, SQL, Go, R"]), cvText);

    expect(result.cv.sections[0]?.items).toEqual(["JavaScript"]);
    expect(result.removed).toEqual(["skill: Java", "skill: SQL", "skill: Go", "skill: R"]);
  });

  it("keeps skills with special characters", () => {
    const result = checkTailoredCv(cvWithSkills(["C#, Node.js"]), "Skills: C#, Node.js");

    expect(result.cv.sections[0]?.items).toEqual(["C#, Node.js"]);
    expect(result.removed).toEqual([]);
  });

  it("removes experience at a company that is not in the CV", () => {
    const realJob = { role: "Senior Developer", company: "Acme Corp", period: "2021 - 2024", bullets: [] };
    const inventedJob = { role: "Lead", company: "Google", period: "2024", bullets: [] };

    const result = checkTailoredCv(cvWithExperience([realJob, inventedJob]), originalCv);

    expect(result.cv.sections[0]?.entries).toEqual([realJob]);
    expect(result.removed).toEqual(["company: Google"]);
  });

  it("checks each skill inside a grouped line and keeps the label", () => {
    const result = checkTailoredCv(cvWithSkills(["Frontend: React, TypeScript, Vue"]), originalCv);

    expect(result.cv.sections[0]?.items).toEqual(["Frontend: React, TypeScript"]);
    expect(result.removed).toEqual(["skill: Vue"]);
  });

  it("drops a grouped line when none of its skills are in the CV", () => {
    const result = checkTailoredCv(cvWithSkills(["Mobile: Swift, Kotlin", "Backend: Node.js"]), originalCv);

    expect(result.cv.sections[0]?.items).toEqual(["Backend: Node.js"]);
    expect(result.removed).toEqual(["skill: Swift", "skill: Kotlin"]);
  });

  it("leaves other sections untouched", () => {
    const cv: TailoredCv = {
      headline: "Full-stack engineer",
      sections: [{ title: "Languages", type: "other", items: ["Klingon (fluent)"], entries: [] }],
      changes: [],
    };

    const result = checkTailoredCv(cv, originalCv);

    expect(result.cv.sections[0]?.items).toEqual(["Klingon (fluent)"]);
  });
});
