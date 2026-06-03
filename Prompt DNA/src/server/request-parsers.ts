import type { ExportRequest } from "@/src/export/types";
import { EXPORT_FORMATS } from "@/src/export/exporter";
import {
  ALL_PROMPT_OUTPUT_TYPES,
  type PromptGenerationOptions,
  type PromptGenerationRequest,
  type PromptOutputType,
  type PromptReplacementConfig,
} from "@/src/prompt-generation/types";
import { validateGeneratedPromptSet } from "@/src/prompt-generation/schema";
import type { GeminiAnalysisPromptContext, SupportedImageMimeType, VisualDNAExtractionInput } from "@/src/visual-dna";
import { validateVisualDNA } from "@/src/visual-dna";
import { AppError } from "./errors";
import {
  assertArrayLength,
  assertContentLength,
  isRecord,
  readEnum,
  readJsonObject,
  readLimitedString,
  readOptionalBoolean,
  readOptionalEnum,
  readOptionalLimitedString,
  readOptionalRecord,
  readStringArray,
  type UnknownRecord,
} from "./validation";

const SUPPORTED_IMAGE_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/heic", "image/heif"] as const;
const REPLACEMENT_TARGETS = ["person", "product", "brand", "vehicle", "food_item", "object", "environment", "none"] as const;
const STYLE_LOCK_LEVELS = ["light", "medium", "strong", "exact_layout"] as const;
const PROMPT_LENGTHS = ["short", "medium", "detailed"] as const;
const MAX_CONTEXT_FIELD_LENGTH = 1_000;
const MAX_REPLACEMENT_DESCRIPTION_LENGTH = 2_000;
const MAX_PROJECT_FILENAME_LENGTH = 180;

export interface RequestParserLimits {
  readonly maxImageBytes: number;
  readonly maxJsonBodyBytes: number;
}

export async function parseAnalyzeRequest(
  request: Request,
  requestId: string,
  limits: RequestParserLimits
): Promise<VisualDNAExtractionInput> {
  const contentType = request.headers.get("content-type") ?? "";
  assertContentLength(request, limits.maxJsonBodyBytes);

  if (contentType.includes("multipart/form-data")) {
    return parseMultipartAnalyzeRequest(request, requestId, limits.maxImageBytes);
  }

  const body = await readJsonObject(request, limits.maxJsonBodyBytes);
  const context = readContext(readOptionalRecord(body, "context"));
  const fileName = readOptionalLimitedString(body, "fileName", MAX_PROJECT_FILENAME_LENGTH);
  const image = readLimitedString(body, "image", Math.ceil(limits.maxImageBytes * 1.45) + 128);
  const base64Image = stripDataUrlPrefix(image);
  assertBase64Payload(base64Image);
  const inputBytes = estimateBase64Bytes(base64Image);

  if (inputBytes > limits.maxImageBytes) {
    throw new AppError(`Image exceeds the ${limits.maxImageBytes} byte limit.`, "PAYLOAD_TOO_LARGE", 413, {
      maxImageBytes: limits.maxImageBytes,
      receivedBytes: inputBytes,
    });
  }

  return {
    image,
    mimeType: readImageMimeType(body.mimeType, image),
    traceId: requestId,
    abortSignal: request.signal,
    ...(fileName !== undefined ? { fileName } : {}),
    ...(context !== undefined ? { context } : {}),
  };
}

function readImageMimeType(value: unknown, image: string): SupportedImageMimeType {
  if (value !== undefined && value !== null) {
    return readEnum(value, SUPPORTED_IMAGE_MIME_TYPES, "mimeType");
  }

  const dataUrlMimeType = /^data:([^;]+);base64,/i.exec(image)?.[1];

  if (!dataUrlMimeType) {
    throw new AppError("Field \"mimeType\" is required when image is not a data URL.", "VALIDATION_FAILED", 422);
  }

  return readEnum(dataUrlMimeType, SUPPORTED_IMAGE_MIME_TYPES, "mimeType");
}

export async function parseGenerateRequest(
  request: Request,
  requestId: string,
  limits: Pick<RequestParserLimits, "maxJsonBodyBytes">
): Promise<PromptGenerationRequest> {
  const body = await readJsonObject(request, limits.maxJsonBodyBytes);
  const visualDNA = validateVisualDNA(body.visualDNA);
  const replacement = readReplacement(readOptionalRecord(body, "replacement"));
  const options = readPromptOptions(readOptionalRecord(body, "options"));

  return {
    visualDNA,
    replacement,
    options,
    requestId,
  };
}

export async function parseExportRequest(
  request: Request,
  limits: Pick<RequestParserLimits, "maxJsonBodyBytes">
): Promise<ExportRequest> {
  const body = await readJsonObject(request, limits.maxJsonBodyBytes);
  const format = readEnum(body.format, EXPORT_FORMATS, "format");
  const visualDNA = body.visualDNA === undefined || body.visualDNA === null ? undefined : validateVisualDNA(body.visualDNA);
  const promptSet = body.promptSet === undefined || body.promptSet === null ? undefined : validatePromptSetForExport(body.promptSet);
  const fileName = readOptionalLimitedString(body, "fileName", MAX_PROJECT_FILENAME_LENGTH);

  return {
    format,
    ...(visualDNA !== undefined ? { visualDNA } : {}),
    ...(promptSet !== undefined ? { promptSet } : {}),
    ...(fileName !== undefined ? { fileName } : {}),
  };
}

async function parseMultipartAnalyzeRequest(
  request: Request,
  requestId: string,
  maxImageBytes: number
): Promise<VisualDNAExtractionInput> {
  const formData = await request.formData();
  const image = formData.get("image");

  if (!(image instanceof File)) {
    throw new AppError('Multipart field "image" must contain a file.', "VALIDATION_FAILED", 422);
  }

  const mimeType = readEnum(image.type, SUPPORTED_IMAGE_MIME_TYPES, "image.type");
  const context = readContextFromForm(formData);

  if (image.size > maxImageBytes) {
    throw new AppError(`Image exceeds the ${maxImageBytes} byte limit.`, "PAYLOAD_TOO_LARGE", 413, {
      maxImageBytes,
      receivedBytes: image.size,
    });
  }

  const bytes = new Uint8Array(await image.arrayBuffer());

  return {
    image: bytes,
    mimeType,
    fileName: image.name.slice(0, MAX_PROJECT_FILENAME_LENGTH),
    traceId: requestId,
    abortSignal: request.signal,
    ...(context !== undefined ? { context } : {}),
  };
}

function readContext(value: UnknownRecord | undefined): GeminiAnalysisPromptContext | undefined {
  if (!value) {
    return undefined;
  }

  const productName = readOptionalLimitedString(value, "productName", MAX_CONTEXT_FIELD_LENGTH);
  const brandName = readOptionalLimitedString(value, "brandName", MAX_CONTEXT_FIELD_LENGTH);
  const campaignContext = readOptionalLimitedString(value, "campaignContext", MAX_CONTEXT_FIELD_LENGTH);
  const userGoal = readOptionalLimitedString(value, "userGoal", MAX_CONTEXT_FIELD_LENGTH);
  const replacementIntent = readOptionalLimitedString(value, "replacementIntent", MAX_CONTEXT_FIELD_LENGTH);
  const context: GeminiAnalysisPromptContext = {
    ...(productName !== undefined ? { productName } : {}),
    ...(brandName !== undefined ? { brandName } : {}),
    ...(campaignContext !== undefined ? { campaignContext } : {}),
    ...(userGoal !== undefined ? { userGoal } : {}),
    ...(replacementIntent !== undefined ? { replacementIntent } : {}),
  };

  return Object.keys(context).length > 0 ? context : undefined;
}

function readContextFromForm(formData: FormData): GeminiAnalysisPromptContext | undefined {
  const productName = readOptionalFormString(formData, "productName");
  const brandName = readOptionalFormString(formData, "brandName");
  const campaignContext = readOptionalFormString(formData, "campaignContext");
  const userGoal = readOptionalFormString(formData, "userGoal");
  const replacementIntent = readOptionalFormString(formData, "replacementIntent");
  const context: GeminiAnalysisPromptContext = {
    ...(productName !== undefined ? { productName } : {}),
    ...(brandName !== undefined ? { brandName } : {}),
    ...(campaignContext !== undefined ? { campaignContext } : {}),
    ...(userGoal !== undefined ? { userGoal } : {}),
    ...(replacementIntent !== undefined ? { replacementIntent } : {}),
  };

  return Object.keys(context).length > 0 ? context : undefined;
}

function readReplacement(value: UnknownRecord | undefined): PromptReplacementConfig {
  if (!value) {
    return {
      target: "none",
      description: "",
      preserveOriginalLayout: true,
      adaptEnvironmentToReplacement: false,
      lockedElements: [],
      flexibleElements: [],
    };
  }

  const target = readOptionalEnum(value, "target", REPLACEMENT_TARGETS, "none");
  const description = readOptionalLimitedString(value, "description", MAX_REPLACEMENT_DESCRIPTION_LENGTH) ?? "";

  if (target !== "none" && description.trim().length === 0) {
    throw new AppError('replacement.description is required when replacement.target is not "none".', "VALIDATION_FAILED", 422);
  }

  return {
    target,
    description,
    preserveOriginalLayout: readOptionalBoolean(value, "preserveOriginalLayout", true),
    adaptEnvironmentToReplacement: readOptionalBoolean(value, "adaptEnvironmentToReplacement", false),
    lockedElements: readLimitedStringArray(value, "lockedElements", 24, 240),
    flexibleElements: readLimitedStringArray(value, "flexibleElements", 24, 240),
  };
}

function readPromptOptions(value: UnknownRecord | undefined): PromptGenerationOptions {
  if (!value) {
    return {
      styleLockLevel: "medium",
      promptLength: "detailed",
      includeNegativePrompt: true,
      outputTypes: ALL_PROMPT_OUTPUT_TYPES,
    };
  }

  return {
    styleLockLevel: readOptionalEnum(value, "styleLockLevel", STYLE_LOCK_LEVELS, "medium"),
    promptLength: readOptionalEnum(value, "promptLength", PROMPT_LENGTHS, "detailed"),
    includeNegativePrompt: readOptionalBoolean(value, "includeNegativePrompt", true),
    outputTypes: readPromptOutputTypes(value),
  };
}

function readPromptOutputTypes(value: UnknownRecord): readonly PromptOutputType[] {
  const rawOutputTypes = value.outputTypes;

  if (rawOutputTypes === undefined || rawOutputTypes === null) {
    return ALL_PROMPT_OUTPUT_TYPES;
  }

  if (!Array.isArray(rawOutputTypes) || rawOutputTypes.length === 0) {
    throw new AppError("options.outputTypes must be a non-empty array.", "VALIDATION_FAILED", 422);
  }

  const outputTypes = rawOutputTypes.map((item, index) => readEnum(item, ALL_PROMPT_OUTPUT_TYPES, `options.outputTypes[${index}]`));
  assertArrayLength(outputTypes, "options.outputTypes", ALL_PROMPT_OUTPUT_TYPES.length);
  return [...new Set(outputTypes)];
}

function validatePromptSetForExport(value: unknown): ExportRequest["promptSet"] {
  if (!isRecord(value) || !Array.isArray(value.prompts)) {
    throw new AppError("promptSet must be a generated prompt set object.", "VALIDATION_FAILED", 422);
  }

  const expectedTypes = value.prompts
    .filter(isRecord)
    .map((prompt) => prompt.type)
    .filter((type): type is (typeof ALL_PROMPT_OUTPUT_TYPES)[number] => typeof type === "string" && ALL_PROMPT_OUTPUT_TYPES.includes(type));

  return validateGeneratedPromptSet(value, expectedTypes);
}

function readOptionalFormString(formData: FormData, key: string): string | undefined {
  const value = formData.get(key);

  if (value === null) {
    return undefined;
  }

  if (typeof value !== "string") {
    throw new AppError(`Multipart field "${key}" must be a string.`, "VALIDATION_FAILED", 422);
  }

  if (value.length > MAX_CONTEXT_FIELD_LENGTH) {
    throw new AppError(`Multipart field "${key}" exceeds the ${MAX_CONTEXT_FIELD_LENGTH} character limit.`, "VALIDATION_FAILED", 422);
  }

  return value;
}

function readLimitedStringArray(
  input: UnknownRecord,
  key: string,
  maxItems: number,
  maxLength: number
): readonly string[] {
  const values = readStringArray(input, key);
  assertArrayLength(values, key, maxItems);

  for (const [index, value] of values.entries()) {
    if (value.length > maxLength) {
      throw new AppError(`Field "${key}[${index}]" exceeds the ${maxLength} character limit.`, "VALIDATION_FAILED", 422);
    }
  }

  return values;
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
    throw new AppError("Field \"image\" must contain valid base64 image data.", "VALIDATION_FAILED", 422);
  }
}

export type ParsedAnalyzeRequest = Awaited<ReturnType<typeof parseAnalyzeRequest>>;
export type ParsedGenerateRequest = Awaited<ReturnType<typeof parseGenerateRequest>>;
export type ParsedExportRequest = Awaited<ReturnType<typeof parseExportRequest>>;
export type ParsedImageMimeType = SupportedImageMimeType;
