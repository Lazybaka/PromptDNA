import { Buffer } from "node:buffer";
import { GoogleGenAI } from "@google/genai";
import { buildGeminiVisualDNAPrompt } from "./gemini-analysis-prompt";
import type {
  SupportedImageMimeType,
  VisualDNAExtractionInput,
  VisualDNAExtractionOptions,
  VisualDNAExtractionResult,
} from "./types";
import { VisualDNAExtractionError } from "./types";
import { validateVisualDNA, VISUAL_DNA_JSON_SCHEMA } from "./visual-dna-schema";

const DEFAULT_MODEL = "gemini-2.5-flash";
const DEFAULT_TIMEOUT_MS = 45_000;
const DEFAULT_MAX_INLINE_IMAGE_BYTES = 19 * 1024 * 1024;
const DEFAULT_MAX_RETRIES = 2;

const SUPPORTED_MIME_TYPES = new Set<SupportedImageMimeType>([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/heic",
  "image/heif",
]);

interface GeminiGenerateContentResponse {
  readonly text?: string;
  readonly candidates?: readonly {
    readonly content?: {
      readonly parts?: readonly {
        readonly text?: string;
      }[];
    };
    readonly finishReason?: string;
  }[];
  readonly usageMetadata?: {
    readonly promptTokenCount?: number;
    readonly candidatesTokenCount?: number;
    readonly totalTokenCount?: number;
  };
  readonly promptFeedback?: unknown;
}

interface PreparedImage {
  readonly base64: string;
  readonly byteLength: number;
}

export class VisualDNAExtractionEngine {
  private readonly ai: GoogleGenAI;
  private readonly model: string;
  private readonly timeoutMs: number;
  private readonly maxInlineImageBytes: number;
  private readonly maxRetries: number;
  private readonly temperature: number;
  private readonly topP: number;
  private readonly maxOutputTokens: number;

  public constructor(options: VisualDNAExtractionOptions) {
    if (options.apiKey.trim().length === 0) {
      throw new VisualDNAExtractionError("Gemini API key is required.", "MISSING_API_KEY", false);
    }

    this.ai = new GoogleGenAI({ apiKey: options.apiKey });
    this.model = options.model ?? DEFAULT_MODEL;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxInlineImageBytes = options.maxInlineImageBytes ?? DEFAULT_MAX_INLINE_IMAGE_BYTES;
    this.maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
    this.temperature = options.temperature ?? 0.15;
    this.topP = options.topP ?? 0.9;
    this.maxOutputTokens = options.maxOutputTokens ?? 8192;
  }

  public async analyzeImage(input: VisualDNAExtractionInput): Promise<VisualDNAExtractionResult> {
    const startedAt = Date.now();
    const requestId = input.traceId ?? makeRequestId();

    this.assertSupportedMimeType(input.mimeType);
    const preparedImage = this.prepareImage(input.image);

    if (preparedImage.byteLength > this.maxInlineImageBytes) {
      throw new VisualDNAExtractionError(
        `Image is too large for inline Gemini analysis. Received ${preparedImage.byteLength} bytes.`,
        "IMAGE_TOO_LARGE",
        false,
        {
          maxInlineImageBytes: this.maxInlineImageBytes,
          receivedBytes: preparedImage.byteLength,
          recommendation: "Upload the image through the Gemini Files API or downsample before analysis.",
        }
      );
    }

    const prompt = buildGeminiVisualDNAPrompt(input.context);
    let attempts = 0;

    const response = await withRetry(
      async () => {
        attempts += 1;
        return this.callGemini(prompt, preparedImage.base64, input.mimeType, input.abortSignal);
      },
      this.maxRetries,
      requestId
    );

    const rawText = extractText(response);
    const parsed = parseJsonPayload(rawText);
    const visualDNA = validateVisualDNA(parsed);

    return {
      visualDNA,
      metadata: {
        model: this.model,
        requestId,
        durationMs: Date.now() - startedAt,
        inputMimeType: input.mimeType,
        inputBytes: preparedImage.byteLength,
        attempts,
        usage: {
          promptTokenCount: response.usageMetadata?.promptTokenCount,
          candidatesTokenCount: response.usageMetadata?.candidatesTokenCount,
          totalTokenCount: response.usageMetadata?.totalTokenCount,
        },
      },
    };
  }

  private async callGemini(
    prompt: string,
    base64Image: string,
    mimeType: SupportedImageMimeType,
    abortSignal?: AbortSignal
  ): Promise<GeminiGenerateContentResponse> {
    try {
      const request = this.ai.models.generateContent({
        model: this.model,
        contents: [
          {
            inlineData: {
              mimeType,
              data: base64Image,
            },
          },
          {
            text: prompt,
          },
        ],
        config: {
          temperature: this.temperature,
          topP: this.topP,
          maxOutputTokens: this.maxOutputTokens,
          responseMimeType: "application/json",
          responseJsonSchema: VISUAL_DNA_JSON_SCHEMA,
        },
      });

      return await withTimeout(request as Promise<GeminiGenerateContentResponse>, this.timeoutMs, abortSignal);
    } catch (error) {
      if (error instanceof VisualDNAExtractionError) {
        throw error;
      }

      throw new VisualDNAExtractionError(
        "Gemini SDK request failed before a valid response was received.",
        "GEMINI_REQUEST_FAILED",
        isRetryableGeminiSdkError(error),
        {
          errorType: error instanceof Error ? error.name : typeof error,
          status: readStatusCode(error),
        }
      );
    }
  }

  private prepareImage(image: VisualDNAExtractionInput["image"]): PreparedImage {
    if (typeof image === "string") {
      const base64 = stripDataUrlPrefix(image);
      assertBase64Payload(base64);
      return {
        base64,
        byteLength: estimateBase64Bytes(base64),
      };
    }

    const bytes = image instanceof ArrayBuffer ? new Uint8Array(image) : image;

    return {
      base64: Buffer.from(bytes).toString("base64"),
      byteLength: bytes.byteLength,
    };
  }

  private assertSupportedMimeType(mimeType: SupportedImageMimeType): void {
    if (!SUPPORTED_MIME_TYPES.has(mimeType)) {
      throw new VisualDNAExtractionError(`Unsupported image MIME type: ${mimeType}`, "UNSUPPORTED_IMAGE_TYPE", false, {
        supportedMimeTypes: Array.from(SUPPORTED_MIME_TYPES),
      });
    }
  }
}

async function withRetry<T>(operation: () => Promise<T>, maxRetries: number, requestId: string): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      if (!isRetryableError(error) || attempt >= maxRetries) {
        throw error;
      }

      await sleep(backoffDelayMs(attempt, requestId));
    }
  }

  throw lastError;
}

function extractText(response: GeminiGenerateContentResponse): string {
  const directText = response.text?.trim();

  if (directText) {
    return directText;
  }

  const text = response.candidates
    ?.flatMap((candidate) => candidate.content?.parts ?? [])
    .map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!text) {
    throw new VisualDNAExtractionError("Gemini returned no text content.", "EMPTY_GEMINI_RESPONSE", true, {
      promptFeedback: response.promptFeedback,
      finishReason: response.candidates?.[0]?.finishReason,
    });
  }

  return text;
}

function parseJsonPayload(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    const fencedMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);

    if (fencedMatch?.[1]) {
      return JSON.parse(fencedMatch[1]);
    }

    throw new VisualDNAExtractionError("Gemini returned invalid JSON.", "INVALID_JSON_RESPONSE", true, {
      preview: text.slice(0, 500),
    });
  }
}

function stripDataUrlPrefix(value: string): string {
  const commaIndex = value.indexOf(",");

  if (value.startsWith("data:") && commaIndex >= 0) {
    return value.slice(commaIndex + 1);
  }

  return value;
}

function estimateBase64Bytes(base64: string): number {
  const normalized = base64.replace(/\s/g, "");
  const padding = normalized.endsWith("==") ? 2 : normalized.endsWith("=") ? 1 : 0;
  return Math.floor((normalized.length * 3) / 4) - padding;
}

function assertBase64Payload(base64: string): void {
  const normalized = base64.replace(/\s/g, "");

  if (normalized.length === 0 || normalized.length % 4 !== 0 || !/^[a-zA-Z0-9+/]+={0,2}$/.test(normalized)) {
    throw new VisualDNAExtractionError("Image string must contain valid base64 image data.", "INVALID_IMAGE_DATA", false);
  }
}

function isRetryableError(error: unknown): boolean {
  return error instanceof VisualDNAExtractionError && error.retryable;
}

function backoffDelayMs(attempt: number, requestId: string): number {
  const base = 400 * 2 ** attempt;
  const jitterSeed = Array.from(requestId).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const jitter = jitterSeed % 250;
  return base + jitter;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeRequestId(): string {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `vdna_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, abortSignal?: AbortSignal): Promise<T> {
  if (abortSignal?.aborted) {
    return Promise.reject(
      new VisualDNAExtractionError("Gemini request was aborted before it started.", "REQUEST_ABORTED", false, {
        reason: abortSignal.reason,
      })
    );
  }

  return new Promise<T>((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new VisualDNAExtractionError("Gemini request timed out.", "GEMINI_TIMEOUT", false, { timeoutMs }));
    }, timeoutMs);

    const abort = () => {
      clearTimeout(timeout);
      reject(
        new VisualDNAExtractionError("Gemini request was aborted.", "REQUEST_ABORTED", false, {
          reason: abortSignal?.reason,
        })
      );
    };

    abortSignal?.addEventListener("abort", abort, { once: true });

    promise.then(
      (value) => {
        clearTimeout(timeout);
        abortSignal?.removeEventListener("abort", abort);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timeout);
        abortSignal?.removeEventListener("abort", abort);
        reject(error);
      }
    );
  });
}

function isRetryableGeminiSdkError(error: unknown): boolean {
  const status = readStatusCode(error);

  if (status !== undefined) {
    return status === 408 || status === 409 || status === 429 || status >= 500;
  }

  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    return message.includes("rate") || message.includes("temporar") || message.includes("unavailable");
  }

  return false;
}

function readStatusCode(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }

  for (const key of ["status", "statusCode", "code"]) {
    const value = (error as Record<string, unknown>)[key];

    if (typeof value === "number") {
      return value;
    }

    if (typeof value === "string") {
      const parsed = Number.parseInt(value, 10);

      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return undefined;
}
