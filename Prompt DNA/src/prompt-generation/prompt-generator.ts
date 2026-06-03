import { GoogleGenAI } from "@google/genai";
import { AppError } from "@/src/server/errors";
import { PROMPT_SET_JSON_SCHEMA, validateGeneratedPromptSet } from "./schema";
import type { PromptGenerationRequest, PromptGenerationResult } from "./types";

interface GeminiGenerateContentResponse {
  readonly text?: string;
  readonly candidates?: readonly {
    readonly content?: {
      readonly parts?: readonly {
        readonly text?: string;
      }[];
    };
  }[];
  readonly usageMetadata?: {
    readonly promptTokenCount?: number;
    readonly candidatesTokenCount?: number;
    readonly totalTokenCount?: number;
  };
}

export interface PromptGeneratorOptions {
  readonly apiKey: string;
  readonly model: string;
  readonly timeoutMs?: number;
}

export class PromptGenerator {
  private readonly ai: GoogleGenAI;
  private readonly model: string;
  private readonly timeoutMs: number;

  public constructor(options: PromptGeneratorOptions) {
    if (options.apiKey.trim().length === 0) {
      throw new AppError("Gemini API key is required.", "CONFIGURATION_ERROR", 500);
    }

    this.ai = new GoogleGenAI({ apiKey: options.apiKey });
    this.model = options.model;
    this.timeoutMs = options.timeoutMs ?? 45_000;
  }

  public async generate(request: PromptGenerationRequest): Promise<PromptGenerationResult> {
    const startedAt = Date.now();
    const response = await this.callGemini(request);

    const rawText = extractText(response);
    const parsed = parseJson(rawText);
    const promptSet = validateGeneratedPromptSet(parsed, request.options.outputTypes);

    return {
      promptSet,
      metadata: {
        model: this.model,
        requestId: request.requestId,
        durationMs: Date.now() - startedAt,
        usage: {
          promptTokenCount: response.usageMetadata?.promptTokenCount,
          candidatesTokenCount: response.usageMetadata?.candidatesTokenCount,
          totalTokenCount: response.usageMetadata?.totalTokenCount,
        },
      },
    };
  }

  private async callGemini(request: PromptGenerationRequest): Promise<GeminiGenerateContentResponse> {
    try {
      return await withTimeout(
        this.ai.models.generateContent({
          model: this.model,
          contents: buildPromptGenerationInstruction(request),
          config: {
            temperature: 0.25,
            topP: 0.9,
            maxOutputTokens: 12_000,
            responseMimeType: "application/json",
            responseJsonSchema: PROMPT_SET_JSON_SCHEMA,
          },
        }) as Promise<GeminiGenerateContentResponse>,
        this.timeoutMs
      );
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError("Gemini could not generate prompts.", "GEMINI_ERROR", 502, {
        errorType: error instanceof Error ? error.name : typeof error,
        status: readStatusCode(error),
      });
    }
  }
}

function buildPromptGenerationInstruction(request: PromptGenerationRequest): string {
  return `
You are PromptDNA's prompt translation engine.

Generate platform-ready prompts from the provided VisualDNA. Preserve the source image's reusable visual style while applying the requested replacement.

Required output types:
${request.options.outputTypes.map((type) => `- ${type}`).join("\n")}

Prompt behavior:
- Preserve photography, lighting, composition, color grade, mood, materials, reflections, art direction, and marketing style.
- Replace only the requested target unless the user asks the environment to adapt.
- Clearly separate locked style traits from replaceable content.
- For ChatGPT JSON and Gemini JSON, content must be valid serialized JSON.
- For Midjourney, include concise visual clauses and useful parameters when appropriate.
- For Flux, prioritize realism, material fidelity, lighting, and prompt adherence.
- For Stable Diffusion, include a strong positive prompt and a negative prompt.
- Avoid direct copying of protected logos, exact trademarks, or identifiable private people.
- Return only JSON matching the schema.

Replacement:
${JSON.stringify(request.replacement, null, 2)}

Options:
${JSON.stringify(request.options, null, 2)}

VisualDNA:
${JSON.stringify(request.visualDNA, null, 2)}
`.trim();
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
    throw new AppError("Gemini returned an empty prompt generation response.", "GEMINI_ERROR", 502);
  }

  return text;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    const fencedMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);

    if (fencedMatch?.[1]) {
      return JSON.parse(fencedMatch[1]);
    }

    throw new AppError("Gemini returned invalid JSON for prompt generation.", "GEMINI_ERROR", 502, {
      preview: text.slice(0, 500),
    });
  }
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new AppError("Gemini prompt generation timed out.", "GEMINI_ERROR", 504, { timeoutMs }));
    }, timeoutMs);

    promise.then(
      (value) => {
        clearTimeout(timeout);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timeout);
        reject(error);
      }
    );
  });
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
