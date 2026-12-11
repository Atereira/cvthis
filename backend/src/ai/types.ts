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
