import { AppError } from "./errors";

interface Bucket {
  readonly resetAt: number;
  count: number;
}

export interface RateLimitResult {
  readonly limit: number;
  readonly remaining: number;
  readonly resetAt: string;
  readonly retryAfterSeconds: number;
}

const buckets = new Map<string, Bucket>();

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-vercel-forwarded-for") ?? request.headers.get("x-forwarded-for");

  if (forwardedFor) {
    return sanitizeClientIdentifier(forwardedFor.split(",")[0]?.trim() || "unknown");
  }

  return sanitizeClientIdentifier(request.headers.get("x-real-ip") ?? "unknown");
}

export function enforceRateLimit(
  request: Request,
  routeName: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const ip = getClientIp(request);
  const key = `${sanitizeClientIdentifier(routeName)}:${ip}`;
  const now = Date.now();
  const existing = buckets.get(key);
  const activeBucket = existing && existing.resetAt > now ? existing : { count: 0, resetAt: now + windowMs };

  activeBucket.count += 1;
  buckets.set(key, activeBucket);
  pruneExpiredBuckets(now);

  const remaining = Math.max(0, limit - activeBucket.count);
  const result = {
    limit,
    remaining,
    resetAt: new Date(activeBucket.resetAt).toISOString(),
    retryAfterSeconds: Math.max(1, Math.ceil((activeBucket.resetAt - now) / 1000)),
  };

  if (activeBucket.count > limit) {
    throw new AppError("Too many requests. Please retry after the rate limit resets.", "RATE_LIMITED", 429, result);
  }

  return result;
}

function sanitizeClientIdentifier(value: string): string {
  const sanitized = value.replace(/[^a-zA-Z0-9.:_-]/g, "").slice(0, 128);
  return sanitized.length > 0 ? sanitized : "unknown";
}

export function rateLimitHeaders(result: RateLimitResult): HeadersInit {
  return {
    "x-ratelimit-limit": result.limit.toString(),
    "x-ratelimit-remaining": result.remaining.toString(),
    "x-ratelimit-reset": result.resetAt,
    ...(result.remaining === 0 ? { "retry-after": result.retryAfterSeconds.toString() } : {}),
  };
}

function pruneExpiredBuckets(now: number): void {
  if (buckets.size < 2_000) {
    return;
  }

  for (const [key, bucket] of buckets.entries()) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }

  if (buckets.size > 5_000) {
    const overflow = buckets.size - 5_000;
    let deleted = 0;

    for (const key of buckets.keys()) {
      buckets.delete(key);
      deleted += 1;

      if (deleted >= overflow) {
        break;
      }
    }
  }
}
