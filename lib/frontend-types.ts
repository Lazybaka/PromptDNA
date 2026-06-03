import type { VisualDNA } from "@/src/visual-dna";
import type { GeneratedPromptSet, PromptOutputType, PromptReplacementConfig } from "@/src/prompt-generation/types";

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

export interface AnalyzeApiData {
  readonly visualDNA: VisualDNA;
  readonly metadata: {
    readonly model: string;
    readonly requestId: string;
    readonly durationMs: number;
    readonly inputMimeType: string;
    readonly inputBytes: number;
    readonly attempts: number;
    readonly usage: {
      readonly promptTokenCount: number | undefined;
      readonly candidatesTokenCount: number | undefined;
      readonly totalTokenCount: number | undefined;
    };
  };
}

export interface GenerateApiData {
  readonly promptSet: GeneratedPromptSet;
  readonly metadata: {
    readonly model: string;
    readonly requestId: string;
    readonly durationMs: number;
    readonly usage: {
      readonly promptTokenCount: number | undefined;
      readonly candidatesTokenCount: number | undefined;
      readonly totalTokenCount: number | undefined;
    };
  };
}

export interface StoredAnalysis {
  readonly id: string;
  readonly title: string;
  readonly imagePreviewUrl: string;
  readonly imageName: string;
  readonly category: string;
  readonly createdAt: string;
  readonly visualDNA: VisualDNA;
  readonly promptSet: GeneratedPromptSet;
  readonly replacement: PromptReplacementConfig;
}

export interface PromptTabDefinition {
  readonly type: PromptOutputType;
  readonly label: string;
}
