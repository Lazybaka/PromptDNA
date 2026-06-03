import type { VisualDNA } from "@/src/visual-dna";

export type PromptOutputType =
  | "universal_prompt"
  | "chatgpt_prompt"
  | "chatgpt_json"
  | "gemini_prompt"
  | "gemini_json"
  | "midjourney_prompt"
  | "flux_prompt"
  | "stable_diffusion_prompt";

export type PromptFormat = "text" | "json";
export type PromptLength = "short" | "medium" | "detailed";
export type StyleLockLevel = "light" | "medium" | "strong" | "exact_layout";

export type ReplacementTarget =
  | "person"
  | "product"
  | "brand"
  | "vehicle"
  | "food_item"
  | "object"
  | "environment"
  | "none";

export interface PromptReplacementConfig {
  readonly target: ReplacementTarget;
  readonly description: string;
  readonly preserveOriginalLayout: boolean;
  readonly adaptEnvironmentToReplacement: boolean;
  readonly lockedElements: readonly string[];
  readonly flexibleElements: readonly string[];
}

export interface PromptGenerationOptions {
  readonly styleLockLevel: StyleLockLevel;
  readonly promptLength: PromptLength;
  readonly includeNegativePrompt: boolean;
  readonly outputTypes: readonly PromptOutputType[];
}

export interface PromptGenerationRequest {
  readonly visualDNA: VisualDNA;
  readonly replacement: PromptReplacementConfig;
  readonly options: PromptGenerationOptions;
  readonly requestId: string;
}

export interface GeneratedPrompt {
  readonly type: PromptOutputType;
  readonly format: PromptFormat;
  readonly title: string;
  readonly content: string;
  readonly negativePrompt: string;
  readonly settings: readonly string[];
}

export interface GeneratedPromptSet {
  readonly replacementSummary: string;
  readonly prompts: readonly GeneratedPrompt[];
  readonly warnings: readonly string[];
}

export interface PromptGenerationResult {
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

export const ALL_PROMPT_OUTPUT_TYPES: readonly PromptOutputType[] = [
  "universal_prompt",
  "chatgpt_prompt",
  "chatgpt_json",
  "gemini_prompt",
  "gemini_json",
  "midjourney_prompt",
  "flux_prompt",
  "stable_diffusion_prompt",
];
