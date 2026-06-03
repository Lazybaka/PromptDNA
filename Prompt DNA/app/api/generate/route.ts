import { PromptGenerator } from "@/src/prompt-generation/prompt-generator";
import { getServerEnv } from "@/src/server/env";
import { handleApiRoute } from "@/src/server/route-helpers";
import { parseGenerateRequest } from "@/src/server/request-parsers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  const env = getServerEnv();

  return handleApiRoute(request, "generate", env.generateRateLimit, async ({ requestId, env: routeEnv }) => {
    const input = await parseGenerateRequest(request, requestId, {
      maxJsonBodyBytes: routeEnv.maxJsonBodyBytes,
    });
    const generator = new PromptGenerator({
      apiKey: routeEnv.geminiApiKey,
      model: routeEnv.geminiModel,
      timeoutMs: 50_000,
    });

    return generator.generate(input);
  });
}
