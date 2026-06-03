import { AppError } from "@/src/server/errors";
import type { GeneratedPromptSet, PromptOutputType } from "./types";
import { ALL_PROMPT_OUTPUT_TYPES } from "./types";

export const PROMPT_SET_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["replacementSummary", "prompts", "warnings"],
  properties: {
    replacementSummary: {
      type: "string",
      description: "Short explanation of what changes and what visual style remains locked.",
    },
    prompts: {
      type: "array",
      minItems: 1,
      maxItems: 8,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["type", "format", "title", "content", "negativePrompt", "settings"],
        properties: {
          type: {
            type: "string",
            enum: ALL_PROMPT_OUTPUT_TYPES,
            description: "Prompt output type.",
          },
          format: {
            type: "string",
            enum: ["text", "json"],
            description: "Whether content is natural language or serialized JSON.",
          },
          title: {
            type: "string",
            description: "Human-readable output title.",
          },
          content: {
            type: "string",
            description: "The generated prompt. For JSON outputs, this must be valid serialized JSON.",
          },
          negativePrompt: {
            type: "string",
            description: "Negative prompt or avoidance instructions. Empty string if not applicable.",
          },
          settings: {
            type: "array",
            maxItems: 12,
            items: {
              type: "string",
            },
            description: "Optional model settings or syntax notes.",
          },
        },
      },
    },
    warnings: {
      type: "array",
      maxItems: 10,
      items: {
        type: "string",
      },
      description: "Safety, brand, ambiguity, or prompt fidelity warnings.",
    },
  },
} as const;

export function validateGeneratedPromptSet(value: unknown, expectedTypes: readonly PromptOutputType[]): GeneratedPromptSet {
  if (!isRecord(value)) {
    throw new AppError("Gemini returned a non-object prompt set.", "GEMINI_ERROR", 502);
  }

  const errors: string[] = [];

  if (typeof value.replacementSummary !== "string") {
    errors.push("replacementSummary must be a string.");
  }

  if (!Array.isArray(value.prompts)) {
    errors.push("prompts must be an array.");
  }

  if (!Array.isArray(value.warnings) || value.warnings.some((warning) => typeof warning !== "string")) {
    errors.push("warnings must be an array of strings.");
  }

  if (Array.isArray(value.prompts)) {
    const seen = new Set<string>();

    value.prompts.forEach((prompt, index) => {
      if (!isRecord(prompt)) {
        errors.push(`prompts[${index}] must be an object.`);
        return;
      }

      if (!ALL_PROMPT_OUTPUT_TYPES.includes(prompt.type as PromptOutputType)) {
        errors.push(`prompts[${index}].type is invalid.`);
      } else {
        seen.add(prompt.type as string);
      }

      if (prompt.format !== "text" && prompt.format !== "json") {
        errors.push(`prompts[${index}].format must be text or json.`);
      }

      for (const key of ["title", "content", "negativePrompt"]) {
        if (typeof prompt[key] !== "string") {
          errors.push(`prompts[${index}].${key} must be a string.`);
        }
      }

      if (!Array.isArray(prompt.settings) || prompt.settings.some((setting) => typeof setting !== "string")) {
        errors.push(`prompts[${index}].settings must be an array of strings.`);
      }

      if (prompt.format === "json" && typeof prompt.content === "string") {
        try {
          JSON.parse(prompt.content);
        } catch {
          errors.push(`prompts[${index}].content must be valid JSON for JSON outputs.`);
        }
      }
    });

    for (const expectedType of expectedTypes) {
      if (!seen.has(expectedType)) {
        errors.push(`Missing prompt output type: ${expectedType}.`);
      }
    }
  }

  if (errors.length > 0) {
    throw new AppError("Gemini returned an invalid prompt set.", "GEMINI_ERROR", 502, { errors });
  }

  return value as GeneratedPromptSet;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
