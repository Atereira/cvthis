export type JobToScore = {
  title: string;
  company: string;
  description: string;
};

export type ScoreInput = {
  cvText: string;
  job: JobToScore;
};

export type ScoreResult = {
  score: number;
  summary: string;
  missing: string[];
};

export type TailorInput = ScoreInput;

export type TailoredExperience = {
  role: string;
  company: string;
  period: string;
  bullets: string[];
};

export type TailoredSectionType = "summary" | "skills" | "experience" | "other";

export type TailoredSection = {
  title: string;
  type: TailoredSectionType;
  items: string[];
  entries: TailoredExperience[];
};

export type TailoredCv = {
  headline: string;
  sections: TailoredSection[];
  changes: string[];
};

export type TailorResult = {
  cv: TailoredCv;
  removed: string[];
};

export type AiProvider = {
  name: string;
  scoreJob(input: ScoreInput): Promise<ScoreResult>;
  tailorCv(input: TailorInput): Promise<TailoredCv>;
};

export class AiAccountError extends Error {
  code: "AI_AUTH_FAILED" | "AI_OUT_OF_CREDIT";

  constructor(code: "AI_AUTH_FAILED" | "AI_OUT_OF_CREDIT", detail: string) {
    super(`${code}: ${detail}`);
    this.code = code;
  }
}
