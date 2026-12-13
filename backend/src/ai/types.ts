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

export type JobScorer = {
  name: string;
  scoreJob(input: ScoreInput): Promise<ScoreResult>;
};

export class AiAccountError extends Error {
  code: "AI_AUTH_FAILED" | "AI_OUT_OF_CREDIT";

  constructor(code: "AI_AUTH_FAILED" | "AI_OUT_OF_CREDIT", detail: string) {
    super(`${code}: ${detail}`);
    this.code = code;
  }
}
