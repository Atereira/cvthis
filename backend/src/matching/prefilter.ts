import { KNOWN_SKILLS, SKILL_ALIASES } from "./config.ts";

export type JobText = { id: number; title: string; description: string | null };
export type NewSuggestion = { jobId: number; matched: string[] };

function aliasesOf(skill: string): string[] {
  const wanted = skill.trim().toLowerCase();
  const known = Object.values(SKILL_ALIASES).find((aliases) => aliases.includes(wanted));
  return known ?? [wanted];
}

function mentions(text: string, alias: string): boolean {
  const escapedAlias = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const wholeWord = new RegExp(`(?<![a-z0-9])${escapedAlias}(?![a-z0-9])`, "i");
  return wholeWord.test(text);
}

export function matchSkills(stack: string[], jobText: string): string[] {
  return stack.filter((skill) => {
    const aliases = aliasesOf(skill);
    return aliases.some((alias) => mentions(jobText, alias));
  });
}

export function findSkills(cvText: string): string[] {
  return matchSkills(KNOWN_SKILLS, cvText);
}

export function pickSuggestions(stack: string[], jobs: JobText[]): NewSuggestion[] {
  const suggestions: NewSuggestion[] = [];

  for (const job of jobs) {
    const jobText = `${job.title}\n${job.description ?? ""}`;
    const matched = matchSkills(stack, jobText);

    if (matched.length > 0) {
      suggestions.push({ jobId: job.id, matched });
    }
  }

  return suggestions;
}
