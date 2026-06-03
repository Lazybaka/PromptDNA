export interface ServerEnv {
  readonly geminiApiKey: string;
  readonly geminiModel: string;
  readonly apiRateLimitWindowMs: number;
  readonly analyzeRateLimit: number;
  readonly generateRateLimit: number;
  readonly exportRateLimit: number;
  readonly maxImageBytes: number;
  readonly maxJsonBodyBytes: number;
  readonly maxExportBytes: number;
}

export function getServerEnv(): ServerEnv {
  const geminiApiKey = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY ?? "";

  return {
    geminiApiKey,
    geminiModel: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
    apiRateLimitWindowMs: readPositiveInteger("API_RATE_LIMIT_WINDOW_MS", 60_000),
    analyzeRateLimit: readPositiveInteger("ANALYZE_RATE_LIMIT", 20),
    generateRateLimit: readPositiveInteger("GENERATE_RATE_LIMIT", 40),
    exportRateLimit: readPositiveInteger("EXPORT_RATE_LIMIT", 80),
    maxImageBytes: readPositiveInteger("MAX_IMAGE_BYTES", 18 * 1024 * 1024),
    maxJsonBodyBytes: readPositiveInteger("MAX_JSON_BODY_BYTES", 24 * 1024 * 1024),
    maxExportBytes: readPositiveInteger("MAX_EXPORT_BYTES", 8 * 1024 * 1024),
  };
}

function readPositiveInteger(name: string, fallback: number): number {
  const rawValue = process.env[name];

  if (!rawValue) {
    return fallback;
  }

  const value = Number.parseInt(rawValue, 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}
