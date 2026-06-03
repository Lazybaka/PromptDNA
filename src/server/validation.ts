import { AppError } from "./errors";

export type UnknownRecord = Record<string, unknown>;

export function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function readJsonObject(request: Request, maxBodyBytes?: number): Promise<UnknownRecord> {
  assertContentLength(request, maxBodyBytes);
  const body = (await request.json()) as unknown;

  if (!isRecord(body)) {
    throw new AppError("Request body must be a JSON object.", "BAD_REQUEST", 400);
  }

  return body;
}

export function assertContentLength(request: Request, maxBodyBytes?: number): void {
  if (!maxBodyBytes) {
    return;
  }

  const contentLength = request.headers.get("content-length");

  if (!contentLength) {
    return;
  }

  const size = Number.parseInt(contentLength, 10);

  if (Number.isFinite(size) && size > maxBodyBytes) {
    throw new AppError(`Request body exceeds the ${maxBodyBytes} byte limit.`, "PAYLOAD_TOO_LARGE", 413, {
      maxBodyBytes,
      receivedBytes: size,
    });
  }
}

export function readRequiredString(input: UnknownRecord, key: string): string {
  const value = input[key];

  if (typeof value !== "string" || value.trim().length === 0) {
    throw new AppError(`Field "${key}" is required and must be a non-empty string.`, "VALIDATION_FAILED", 422);
  }

  return value;
}

export function readLimitedString(input: UnknownRecord, key: string, maxLength: number): string {
  const value = readRequiredString(input, key);

  if (value.length > maxLength) {
    throw new AppError(`Field "${key}" exceeds the ${maxLength} character limit.`, "VALIDATION_FAILED", 422, {
      maxLength,
      receivedLength: value.length,
    });
  }

  return value;
}

export function readOptionalString(input: UnknownRecord, key: string): string | undefined {
  const value = input[key];

  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== "string") {
    throw new AppError(`Field "${key}" must be a string.`, "VALIDATION_FAILED", 422);
  }

  return value;
}

export function readOptionalLimitedString(input: UnknownRecord, key: string, maxLength: number): string | undefined {
  const value = readOptionalString(input, key);

  if (value !== undefined && value.length > maxLength) {
    throw new AppError(`Field "${key}" exceeds the ${maxLength} character limit.`, "VALIDATION_FAILED", 422, {
      maxLength,
      receivedLength: value.length,
    });
  }

  return value;
}

export function readOptionalBoolean(input: UnknownRecord, key: string, fallback: boolean): boolean {
  const value = input[key];

  if (value === undefined || value === null) {
    return fallback;
  }

  if (typeof value !== "boolean") {
    throw new AppError(`Field "${key}" must be a boolean.`, "VALIDATION_FAILED", 422);
  }

  return value;
}

export function readOptionalRecord(input: UnknownRecord, key: string): UnknownRecord | undefined {
  const value = input[key];

  if (value === undefined || value === null) {
    return undefined;
  }

  if (!isRecord(value)) {
    throw new AppError(`Field "${key}" must be an object.`, "VALIDATION_FAILED", 422);
  }

  return value;
}

export function readEnum<T extends string>(value: unknown, allowed: readonly T[], fieldName: string): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    throw new AppError(`Field "${fieldName}" must be one of: ${allowed.join(", ")}.`, "VALIDATION_FAILED", 422);
  }

  return value as T;
}

export function readOptionalEnum<T extends string>(
  input: UnknownRecord,
  key: string,
  allowed: readonly T[],
  fallback: T
): T {
  const value = input[key];

  if (value === undefined || value === null) {
    return fallback;
  }

  return readEnum(value, allowed, key);
}

export function readStringArray(input: UnknownRecord, key: string, fallback: readonly string[] = []): readonly string[] {
  const value = input[key];

  if (value === undefined || value === null) {
    return fallback;
  }

  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new AppError(`Field "${key}" must be an array of strings.`, "VALIDATION_FAILED", 422);
  }

  return value;
}

export function assertArrayLength(value: readonly unknown[], fieldName: string, maxItems: number): void {
  if (value.length > maxItems) {
    throw new AppError(`Field "${fieldName}" can contain at most ${maxItems} items.`, "VALIDATION_FAILED", 422, {
      maxItems,
      receivedItems: value.length,
    });
  }
}
