import { matchSkills } from "../matching/prefilter.ts";
import type { TailoredCv, TailoredSection, TailorResult } from "./types.ts";

function appearsInCv(value: string, cvText: string): boolean {
  const lowerCv = cvText.toLowerCase();
  const lowerValue = value.trim().toLowerCase();

  if (lowerCv.includes(lowerValue)) {
    return true;
  }

  const aliasMatches = matchSkills([value], cvText);
  return aliasMatches.length > 0;
}

function checkSkillLine(line: string, cvText: string, removed: string[]): string | null {
  const colonIndex = line.indexOf(":");
  let label = "";
  let skillList = line;
  if (colonIndex !== -1) {
    label = line.slice(0, colonIndex + 1);
    skillList = line.slice(colonIndex + 1);
  }

  const skills = skillList
    .split(",")
    .map((skill) => skill.trim())
    .filter((skill) => skill.length > 0);

  const keptSkills = skills.filter((skill) => {
    const found = appearsInCv(skill, cvText);
    if (!found) {
      removed.push(`skill: ${skill}`);
    }
    return found;
  });

  if (keptSkills.length === 0) {
    return null;
  }

  if (label === "") {
    return keptSkills.join(", ");
  }
  return `${label} ${keptSkills.join(", ")}`;
}

function checkSection(section: TailoredSection, cvText: string, removed: string[]): TailoredSection {
  if (section.type === "skills") {
    const items: string[] = [];
    for (const line of section.items) {
      const checkedLine = checkSkillLine(line, cvText, removed);
      if (checkedLine !== null) {
        items.push(checkedLine);
      }
    }
    return { ...section, items };
  }

  if (section.type === "experience") {
    const entries = section.entries.filter((entry) => {
      const found = appearsInCv(entry.company, cvText);
      if (!found) {
        removed.push(`company: ${entry.company}`);
      }
      return found;
    });
    return { ...section, entries };
  }

  return section;
}

export function checkTailoredCv(cv: TailoredCv, originalCvText: string): TailorResult {
  const removed: string[] = [];

  const sections = cv.sections.map((section) => checkSection(section, originalCvText, removed));

  return {
    cv: { ...cv, sections },
    removed,
  };
}
