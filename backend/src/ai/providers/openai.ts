import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { z } from "zod";
import { log } from "../../utils/helpers.ts";
import { buildScoreMessage, SCORING_INSTRUCTIONS, scoreSchema, toScoreResult } from "../prompt.ts";
import { TAILORING_INSTRUCTIONS, tailoredCvSchema } from "../tailor-prompt.ts";
import {
  AiAccountError,
  type AiProvider,
  type ScoreInput,
  type ScoreResult,
  type TailoredCv,
  type TailorInput,
} from "../types.ts";

export type OpenAiModels = {
  scoring: string;
  tailoring: string;
};

type ModelRequest<Schema extends z.ZodType> = {
  model: string;
  instructions: string;
  message: string;
  schema: Schema;
  formatName: string;
};

function toAccountError(error: unknown): AiAccountError | null {
  if (error instanceof OpenAI.AuthenticationError || error instanceof OpenAI.PermissionDeniedError) {
    return new AiAccountError("AI_AUTH_FAILED", error.message);
  }

  if (error instanceof OpenAI.RateLimitError && error.code === "insufficient_quota") {
    return new AiAccountError("AI_OUT_OF_CREDIT", error.message);
  }

  return null;
}

export function createOpenAiProvider(apiKey: string, models: OpenAiModels): AiProvider {
  const client = new OpenAI({ apiKey });

  async function askModel<Schema extends z.ZodType>(request: ModelRequest<Schema>) {
    let response;
    try {
      response = await client.responses.parse({
        model: request.model,
        store: false,
        input: [
          { role: "system", content: request.instructions },
          { role: "user", content: request.message },
        ],
        text: { format: zodTextFormat(request.schema, request.formatName) },
      });
    } catch (error) {
      const accountError = toAccountError(error);
      if (accountError !== null) {
        throw accountError;
      }
      throw error;
    }

    log("info", "ai_call", {
      provider: "openai",
      model: request.model,
      task: request.formatName,
      status: response.status,
      inputTokens: response.usage?.input_tokens,
      outputTokens: response.usage?.output_tokens,
    });

    if (response.output_parsed === null) {
      throw new Error(`AI_NO_ANSWER: status ${response.status}`);
    }

    return response.output_parsed;
  }

  async function scoreJob(input: ScoreInput): Promise<ScoreResult> {
    const answer = await askModel({
      model: models.scoring,
      instructions: SCORING_INSTRUCTIONS,
      message: buildScoreMessage(input),
      schema: scoreSchema,
      formatName: "job_score",
    });

    return toScoreResult(answer);
  }

  async function tailorCv(input: TailorInput): Promise<TailoredCv> {
    return askModel({
      model: models.tailoring,
      instructions: TAILORING_INSTRUCTIONS,
      message: buildScoreMessage(input),
      schema: tailoredCvSchema,
      formatName: "tailored_cv",
    });
  }

  return { name: "openai", scoreJob, tailorCv };
}
