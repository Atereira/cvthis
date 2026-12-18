import { env } from "../env.ts";
import { checkTailoredCv } from "./check-tailored.ts";
import { AI_MODELS } from "./config.ts";
import { createFakeProvider } from "./providers/fake.ts";
import { createOpenAiProvider } from "./providers/openai.ts";
import { redact } from "./redact.ts";
import type { AiProvider, ScoreInput, ScoreResult, TailorInput, TailorResult } from "./types.ts";

function createProvider(): AiProvider {
  switch (env.AI_PROVIDER) {
    case "openai": {
      return createOpenAiProvider(env.OPENAI_API_KEY, AI_MODELS.openai);
    }
    case "fake": {
      return createFakeProvider();
    }
  }
}

function redactInput(input: ScoreInput): ScoreInput {
  return {
    cvText: redact(input.cvText),
    job: { ...input.job, description: redact(input.job.description) },
  };
}

export function createAi() {
  const provider = createProvider();

  function scoreJob(input: ScoreInput): Promise<ScoreResult> {
    return provider.scoreJob(redactInput(input));
  }

  async function tailorCv(input: TailorInput): Promise<TailorResult> {
    const redactedInput = redactInput(input);
    const tailoredCv = await provider.tailorCv(redactedInput);

    return checkTailoredCv(tailoredCv, redactedInput.cvText);
  }

  return { name: provider.name, scoreJob, tailorCv };
}
