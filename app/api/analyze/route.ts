import { VisualDNAExtractionEngine } from "@/src/visual-dna";
import { getServerEnv } from "@/src/server/env";
import { handleApiRoute } from "@/src/server/route-helpers";
import { parseAnalyzeRequest } from "@/src/server/request-parsers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  const env = getServerEnv();

  return handleApiRoute(request, "analyze", env.analyzeRateLimit, async ({ requestId, env: routeEnv }) => {
    const input = await parseAnalyzeRequest(request, requestId, {
      maxImageBytes: routeEnv.maxImageBytes,
      maxJsonBodyBytes: routeEnv.maxJsonBodyBytes,
    });
    const engine = new VisualDNAExtractionEngine({
      apiKey: routeEnv.geminiApiKey,
      model: routeEnv.geminiModel,
      timeoutMs: 50_000,
      maxInlineImageBytes: routeEnv.maxImageBytes,
    });

    return engine.analyzeImage(input);
  });
}
