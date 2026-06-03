export type ErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "METHOD_NOT_ALLOWED"
  | "RATE_LIMITED"
  | "PAYLOAD_TOO_LARGE"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "VALIDATION_FAILED"
  | "GEMINI_ERROR"
  | "EXPORT_FAILED"
  | "CONFIGURATION_ERROR"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly status: number;
  public readonly details: unknown;

  public constructor(message: string, code: ErrorCode, status: number, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof Error && error.name === "VisualDNAExtractionError") {
    const code = readErrorCode(error);

    if (code === "IMAGE_TOO_LARGE") {
      return new AppError(error.message, "PAYLOAD_TOO_LARGE", 413, readSafeErrorDetails(error));
    }

    if (code === "UNSUPPORTED_IMAGE_TYPE") {
      return new AppError(error.message, "UNSUPPORTED_MEDIA_TYPE", 415, readSafeErrorDetails(error));
    }

    if (code === "REQUEST_ABORTED") {
      return new AppError("Request was aborted.", "BAD_REQUEST", 400);
    }

    if (code === "GEMINI_TIMEOUT") {
      return new AppError("Gemini request timed out.", "GEMINI_ERROR", 504);
    }

    return new AppError("Gemini could not complete the image analysis.", "GEMINI_ERROR", 502, readSafeErrorDetails(error));
  }

  if (error instanceof SyntaxError) {
    return new AppError("Request body contains invalid JSON.", "BAD_REQUEST", 400);
  }

  return new AppError("An unexpected server error occurred.", "INTERNAL_ERROR", 500);
}

function readErrorCode(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { readonly code?: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }

  return undefined;
}

function readSafeErrorDetails(error: unknown): unknown {
  if (typeof error === "object" && error !== null && "details" in error) {
    const details = (error as { readonly details?: unknown }).details;

    if (isSafeDetails(details)) {
      return details;
    }
  }

  return undefined;
}

function isSafeDetails(value: unknown): boolean {
  if (value === undefined || value === null) {
    return true;
  }

  if (typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const unsafeKeys = new Set(["stack", "cause", "body", "apikey", "authorization", "cookie"]);
  return Object.keys(value).every((key) => !unsafeKeys.has(key.toLowerCase()));
}
