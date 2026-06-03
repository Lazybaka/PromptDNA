import { NextResponse } from "next/server";
import { AppError, toAppError } from "./errors";

export interface ApiMeta {
  readonly requestId: string;
  readonly timestamp: string;
  readonly rateLimit?: {
    readonly limit: number;
    readonly remaining: number;
    readonly resetAt: string;
  };
}

export type ApiResponse<T> =
  | {
      readonly ok: true;
      readonly data: T;
      readonly meta: ApiMeta;
    }
  | {
      readonly ok: false;
      readonly error: {
        readonly code: string;
        readonly message: string;
        readonly details?: unknown;
      };
      readonly meta: ApiMeta;
    };

export function jsonOk<T>(data: T, meta: ApiMeta, init?: ResponseInit): NextResponse<ApiResponse<T>> {
  const headers = new Headers(init?.headers);
  applyDefaultHeaders(headers, meta.requestId);

  return NextResponse.json(
    {
      ok: true,
      data,
      meta,
    },
    {
      ...init,
      headers,
    }
  );
}

export function jsonError(error: unknown, meta: ApiMeta, headers?: HeadersInit): NextResponse<ApiResponse<never>> {
  const appError = toAppError(error);
  const body = buildErrorBody(appError, meta);
  const responseHeaders = new Headers(headers);
  applyDefaultHeaders(responseHeaders, meta.requestId);

  if (appError.status === 405) {
    responseHeaders.set("allow", "POST");
  }

  return NextResponse.json(body, {
    status: appError.status,
    headers: responseHeaders,
  });
}

function buildErrorBody(error: AppError, meta: ApiMeta): ApiResponse<never> {
  const base = {
    ok: false as const,
    error: {
      code: error.code,
      message: error.message,
      details: error.details,
    },
    meta,
  };

  if (error.details === undefined) {
    return {
      ok: false,
      error: {
        code: error.code,
        message: error.message,
      },
      meta,
    };
  }

  return base;
}

export function createRequestId(request: Request): string {
  const incomingRequestId = request.headers.get("x-request-id");

  if (incomingRequestId && /^[a-zA-Z0-9._:-]{8,128}$/.test(incomingRequestId)) {
    return incomingRequestId;
  }

  return crypto.randomUUID();
}

export function createMeta(requestId: string, rateLimit?: ApiMeta["rateLimit"]): ApiMeta {
  if (!rateLimit) {
    return {
      requestId,
      timestamp: new Date().toISOString(),
    };
  }

  return {
    requestId,
    timestamp: new Date().toISOString(),
    rateLimit,
  };
}

function applyDefaultHeaders(headers: Headers, requestId: string): void {
  headers.set("x-request-id", requestId);
  headers.set("cache-control", "no-store");
  headers.set("x-content-type-options", "nosniff");
}
