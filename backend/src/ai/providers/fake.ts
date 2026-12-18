import { log } from "../../utils/helpers.ts";
import type { AiProvider, ScoreInput, ScoreResult, TailoredCv, TailorInput } from "../types.ts";

const FAKE_SCORE = 50;
const SUMMARY_LINES = 3;

function firstLines(text: string, count: number): string[] {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  return lines.slice(0, count);
}

export function createFakeProvider(): AiProvider {
  async function scoreJob(input: ScoreInput): Promise<ScoreResult> {
    log("info", "ai_call", { provider: "fake", task: "score", job: input.job.title });

    return {
      score: FAKE_SCORE,
      summary: "Fake AI answer: no real scoring was done.",
      missing: [],
    };
  }

  async function tailorCv(input: TailorInput): Promise<TailoredCv> {
    log("info", "ai_call", { provider: "fake", task: "tailor", job: input.job.title });

    return {
      headline: `Fake tailored CV for ${input.job.title}`,
      sections: [
        {
          title: "Summary",
          type: "summary",
          items: firstLines(input.cvText, SUMMARY_LINES),
          entries: [],
        },
      ],
      changes: ["Fake AI: the CV was not really tailored."],
    };
  }

  return { name: "fake", scoreJob, tailorCv };
}
