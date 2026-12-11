import { env } from "../env.ts";
import { AI_MODELS } from "./config.ts";
import { createOpenAiScorer } from "./providers/openai.ts";
import { redact } from "./redact.ts";
import type { JobScorer, ScoreInput } from "./types.ts";

function createProvider(): JobScorer {
  switch (env.AI_PROVIDER) {
    case "openai": {
      return createOpenAiScorer(env.OPENAI_API_KEY, AI_MODELS.openai);
    }
  }
}

export function createJobScorer(): JobScorer {
  const provider = createProvider();

  function scoreJob(input: ScoreInput) {
    const redactedInput: ScoreInput = {
      cvText: redact(input.cvText),
      job: { ...input.job, description: redact(input.job.description) },
    };
    return provider.scoreJob(redactedInput);
  }

  return { name: provider.name, scoreJob };
}
