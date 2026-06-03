export type SupportedImageMimeType =
  | "image/png"
  | "image/jpeg"
  | "image/webp"
  | "image/heic"
  | "image/heif";

export type AnalysisCategory =
  | "portrait"
  | "fashion_photography"
  | "product_photography"
  | "food_photography"
  | "architecture"
  | "real_estate"
  | "vehicle"
  | "social_media_creative"
  | "advertisement"
  | "packaging"
  | "brand_campaign"
  | "cinematic_scene"
  | "luxury_marketing_asset"
  | "mixed"
  | "unknown";

export type PremiumLevel = "budget" | "mass_market" | "premium" | "luxury" | "unknown";
export type LightSoftness = "hard" | "semi_hard" | "soft" | "diffused" | "mixed" | "unknown";
export type ContrastLevel = "low" | "medium" | "high" | "unknown";
export type SaturationLevel = "muted" | "low" | "medium" | "high" | "vibrant" | "unknown";
export type SymmetryLevel = "none" | "subtle" | "partial" | "strong" | "unknown";

export interface Confidence {
  readonly score: number;
  readonly evidence: readonly string[];
  readonly uncertainty: readonly string[];
}

export interface ColorSwatch {
  readonly name: string;
  readonly hex: string;
  readonly role: "dominant" | "secondary" | "accent" | "neutral" | "shadow" | "highlight";
}

export interface PhotographyAnalysis {
  readonly focalLength: string;
  readonly lens: string;
  readonly aperture: string;
  readonly angle: string;
  readonly framing: string;
  readonly shotType: string;
  readonly depthOfField: string;
  readonly perspective: string;
  readonly cameraHeight: string;
  readonly opticalTraits: readonly string[];
  readonly reusableStyleNotes: readonly string[];
  readonly confidence: Confidence;
}

export interface LightingAnalysis {
  readonly keyLight: string;
  readonly fillLight: string;
  readonly rimLight: string;
  readonly direction: string;
  readonly softness: LightSoftness;
  readonly contrast: ContrastLevel;
  readonly shadowBehavior: string;
  readonly highlightBehavior: string;
  readonly reflectionBehavior: string;
  readonly ambientLight: string;
  readonly reusableStyleNotes: readonly string[];
  readonly confidence: Confidence;
}

export interface CompositionAnalysis {
  readonly symmetry: SymmetryLevel;
  readonly leadingLines: readonly string[];
  readonly framing: string;
  readonly focalPoint: string;
  readonly subjectPlacement: string;
  readonly visualHierarchy: readonly string[];
  readonly negativeSpace: string;
  readonly depthLayering: string;
  readonly cropBehavior: string;
  readonly reusableStyleNotes: readonly string[];
  readonly confidence: Confidence;
}

export interface ColorAnalysis {
  readonly palette: readonly ColorSwatch[];
  readonly grading: string;
  readonly saturation: SaturationLevel;
  readonly contrast: ContrastLevel;
  readonly temperature: "cool" | "neutral" | "warm" | "mixed" | "unknown";
  readonly colorHarmony: string;
  readonly highlightTint: string;
  readonly shadowTint: string;
  readonly reusableStyleNotes: readonly string[];
  readonly confidence: Confidence;
}

export interface BrandAnalysis {
  readonly premiumLevel: PremiumLevel;
  readonly targetAudience: readonly string[];
  readonly advertisingStyle: string;
  readonly brandPersonality: readonly string[];
  readonly visualPositioning: string;
  readonly typographyNotes: string;
  readonly logoOrMarkTreatment: string;
  readonly marketingTechniques: readonly string[];
  readonly reusableStyleNotes: readonly string[];
  readonly confidence: Confidence;
}

export interface ProductAnalysis {
  readonly heroShot: boolean;
  readonly placement: string;
  readonly reflections: string;
  readonly scaleTreatment: string;
  readonly materials: readonly string[];
  readonly textures: readonly string[];
  readonly surfaceFinish: string;
  readonly productPositioning: string;
  readonly packagingOrLabelNotes: string;
  readonly reusableStyleNotes: readonly string[];
  readonly confidence: Confidence;
}

export interface EnvironmentAnalysis {
  readonly atmosphere: string;
  readonly locationStyle: string;
  readonly props: readonly string[];
  readonly surfaces: readonly string[];
  readonly architecturalOrSetStyle: string;
  readonly timeOfDay: string;
  readonly spatialContext: string;
  readonly weatherOrSeason: string;
  readonly reusableStyleNotes: readonly string[];
  readonly confidence: Confidence;
}

export interface ReplaceableElement {
  readonly target:
    | "person"
    | "product"
    | "brand"
    | "vehicle"
    | "food_item"
    | "object"
    | "environment";
  readonly label: string;
  readonly description: string;
  readonly preserveWhenReplacing: readonly string[];
  readonly confidence: Confidence;
}

export interface SafetyFinding {
  readonly code: string;
  readonly severity: "low" | "medium" | "high";
  readonly message: string;
}

export interface VisualDNA {
  readonly schemaVersion: "1.0.0";
  readonly category: AnalysisCategory;
  readonly summary: string;
  readonly photography: PhotographyAnalysis;
  readonly lighting: LightingAnalysis;
  readonly composition: CompositionAnalysis;
  readonly color: ColorAnalysis;
  readonly branding: BrandAnalysis;
  readonly products: ProductAnalysis;
  readonly environment: EnvironmentAnalysis;
  readonly replaceableElements: readonly ReplaceableElement[];
  readonly preservedStyleDirectives: readonly string[];
  readonly lockedElements: readonly string[];
  readonly flexibleElements: readonly string[];
  readonly universalStylePrompt: string;
  readonly negativePromptDirectives: readonly string[];
  readonly safetyFindings: readonly SafetyFinding[];
  readonly overallConfidence: Confidence;
}

export interface GeminiAnalysisPromptContext {
  readonly productName?: string;
  readonly brandName?: string;
  readonly campaignContext?: string;
  readonly userGoal?: string;
  readonly replacementIntent?: string;
}

export interface VisualDNAExtractionInput {
  readonly image: Uint8Array | ArrayBuffer | string;
  readonly mimeType: SupportedImageMimeType;
  readonly fileName?: string;
  readonly context?: GeminiAnalysisPromptContext;
  readonly traceId?: string;
  readonly abortSignal?: AbortSignal;
}

export interface VisualDNAExtractionOptions {
  readonly apiKey: string;
  readonly model?: string;
  readonly timeoutMs?: number;
  readonly maxInlineImageBytes?: number;
  readonly maxRetries?: number;
  readonly temperature?: number;
  readonly topP?: number;
  readonly maxOutputTokens?: number;
}

export interface VisualDNAExtractionResult {
  readonly visualDNA: VisualDNA;
  readonly metadata: {
    readonly model: string;
    readonly requestId: string;
    readonly durationMs: number;
    readonly inputMimeType: SupportedImageMimeType;
    readonly inputBytes: number;
    readonly attempts: number;
    readonly usage: {
      readonly promptTokenCount: number | undefined;
      readonly candidatesTokenCount: number | undefined;
      readonly totalTokenCount: number | undefined;
    };
  };
}

export class VisualDNAExtractionError extends Error {
  public readonly code: string;
  public readonly retryable: boolean;
  public readonly details: unknown;

  public constructor(message: string, code: string, retryable: boolean, details?: unknown) {
    super(message);
    this.name = "VisualDNAExtractionError";
    this.code = code;
    this.retryable = retryable;
    this.details = details;
  }
}
