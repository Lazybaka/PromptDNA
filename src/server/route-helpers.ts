import { createMeta, createRequestId, jsonError, jsonOk } from "./api-response";
import { getServerEnv } from "./env";
import { AppError } from "./errors";
import { logger } from "./logger";
import { enforceRateLimit, getClientIp, rateLimitHeaders, type RateLimitResult } from "./rate-limit";

interface RouteContext {
  readonly requestId: string;
  readonly startedAt: number;
  readonly rateLimit: RateLimitResult;
  readonly env: ReturnType<typeof getServerEnv>;
}

type RouteHandler<T> = (context: RouteContext) => Promise<T>;

export async function handleApiRoute<T>(
  request: Request,
  routeName: "analyze" | "generate" | "export",
  rateLimit: number,
  handler: RouteHandler<T>
): Promise<Response> {
  const requestId = createRequestId(request);
  const startedAt = Date.now();
  const env = getServerEnv();
  let rateLimitResult: RateLimitResult | undefined;

  try {
    if (request.method !== "POST") {
      throw new AppError("Only POST is supported.", "METHOD_NOT_ALLOWED", 405);
    }

    rateLimitResult = enforceRateLimit(request, routeName, rateLimit, env.apiRateLimitWindowMs);
    const userAgent = request.headers.get("user-agent") ?? undefined;

    logger.info("API request started", {
      requestId,
      route: routeName,
      method: request.method,
      ip: getClientIp(request),
      ...(userAgent !== undefined ? { userAgent } : {}),
    });

    if (!env.geminiApiKey) {
      throw new AppError("GEMINI_API_KEY or GOOGLE_API_KEY must be configured.", "CONFIGURATION_ERROR", 500);
    }

    const data = await handler({
      requestId,
      startedAt,
      rateLimit: rateLimitResult,
      env,
    });

    logger.info("API request completed", {
      requestId,
      route: routeName,
      method: request.method,
      status: 200,
      durationMs: Date.now() - startedAt,
    });

    return jsonOk(data, createMeta(requestId, rateLimitResult), {
      headers: rateLimitHeaders(rateLimitResult),
    });
  } catch (error) {
    const appError = error instanceof AppError ? error : undefined;
    const status = appError?.status ?? 500;

    logger.error("API request failed", {
      requestId,
      route: routeName,
      method: request.method,
      status,
      durationMs: Date.now() - startedAt,
      error,
    });

    return jsonError(error, createMeta(requestId, rateLimitResult), rateLimitResult ? rateLimitHeaders(rateLimitResult) : undefined);
  }
}
