import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { log } from "../../utils/helpers.ts";
import { buildScoreMessage, SCORING_INSTRUCTIONS, scoreSchema, toScoreResult } from "../prompt.ts";
import { AiAccountError, type JobScorer, type ScoreInput, type ScoreResult } from "../types.ts";

function toAccountError(error: unknown): AiAccountError | null {
  if (error instanceof OpenAI.AuthenticationError || error instanceof OpenAI.PermissionDeniedError) {
    return new AiAccountError("AI_AUTH_FAILED", error.message);
  }

  if (error instanceof OpenAI.RateLimitError && error.code === "insufficient_quota") {
    return new AiAccountError("AI_OUT_OF_CREDIT", error.message);
  }

  return null;
}

export function createOpenAiScorer(apiKey: string, model: string): JobScorer {
  const client = new OpenAI({ apiKey });

  async function callModel(input: ScoreInput) {
    try {
      return await client.responses.parse({
        model,
        input: [
          { role: "system", content: SCORING_INSTRUCTIONS },
          { role: "user", content: buildScoreMessage(input) },
        ],
        text: { format: zodTextFormat(scoreSchema, "job_score") },
      });
    } catch (error) {
      const accountError = toAccountError(error);
      if (accountError !== null) {
        throw accountError;
      }
      throw error;
    }
  }

  async function scoreJob(input: ScoreInput): Promise<ScoreResult> {
    const response = await callModel(input);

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
