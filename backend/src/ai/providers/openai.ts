import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { log } from "../../utils/helpers.ts";
import { buildScoreMessage, SCORING_INSTRUCTIONS, scoreSchema, toScoreResult } from "../prompt.ts";
import type { JobScorer, ScoreInput, ScoreResult } from "../types.ts";

export function createOpenAiScorer(apiKey: string, model: string): JobScorer {
  const client = new OpenAI({ apiKey });

  async function scoreJob(input: ScoreInput): Promise<ScoreResult> {
    const response = await client.responses.parse({
      model,
      input: [
        { role: "system", content: SCORING_INSTRUCTIONS },
        { role: "user", content: buildScoreMessage(input) },
      ],
      text: { format: zodTextFormat(scoreSchema, "job_score") },
    });

    log("info", "ai_call", {
      provider: "openai",
      model,
      status: response.status,
      inputTokens: response.usage?.input_tokens,
      outputTokens: response.usage?.output_tokens,
    });

    if (response.output_parsed === null) {
      throw new Error(`AI_NO_ANSWER: status ${response.status}`);
    }

    return toScoreResult(response.output_parsed);
  }

  return { name: "openai", scoreJob };
}
