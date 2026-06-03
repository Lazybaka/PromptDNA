import { createPromptDNAExport } from "@/src/export/exporter";
import { createMeta, createRequestId, jsonError } from "@/src/server/api-response";
import { getServerEnv } from "@/src/server/env";
import { AppError } from "@/src/server/errors";
import { logger } from "@/src/server/logger";
import { enforceRateLimit, getClientIp, rateLimitHeaders, type RateLimitResult } from "@/src/server/rate-limit";
import { parseExportRequest } from "@/src/server/request-parsers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  const requestId = createRequestId(request);
  const startedAt = Date.now();
  const env = getServerEnv();
  let rateLimitResult: RateLimitResult | undefined;

  try {
    if (request.method !== "POST") {
      throw new AppError("Only POST is supported.", "METHOD_NOT_ALLOWED", 405);
    }

    rateLimitResult = enforceRateLimit(request, "export", env.exportRateLimit, env.apiRateLimitWindowMs);
    const userAgent = request.headers.get("user-agent") ?? undefined;

    logger.info("API request started", {
      requestId,
      route: "export",
      method: request.method,
      ip: getClientIp(request),
      ...(userAgent !== undefined ? { userAgent } : {}),
    });

    const exportRequest = await parseExportRequest(request, {
      maxJsonBodyBytes: env.maxJsonBodyBytes,
    });
    const result = createPromptDNAExport(exportRequest);

    if (result.bytes > env.maxExportBytes) {
      throw new AppError(`Export exceeds the ${env.maxExportBytes} byte limit.`, "PAYLOAD_TOO_LARGE", 413, {
        maxExportBytes: env.maxExportBytes,
        receivedBytes: result.bytes,
      });
    }

    logger.info("API request completed", {
      requestId,
      route: "export",
      method: request.method,
      status: 200,
      durationMs: Date.now() - startedAt,
      metadata: {
        format: exportRequest.format,
        bytes: result.bytes,
      },
    });

    return new Response(result.body, {
      status: 200,
      headers: {
        ...rateLimitHeaders(rateLimitResult),
        "content-type": result.contentType,
        "content-length": result.bytes.toString(),
        "content-disposition": `attachment; filename="${result.fileName}"`,
        "x-request-id": requestId,
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    const status = error instanceof AppError ? error.status : 500;

    logger.error("API request failed", {
      requestId,
      route: "export",
      method: request.method,
      status,
      durationMs: Date.now() - startedAt,
      error,
    });

    return jsonError(error, createMeta(requestId, rateLimitResult), rateLimitResult ? rateLimitHeaders(rateLimitResult) : undefined);
  }
}
