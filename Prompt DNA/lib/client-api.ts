"use client";

import type { AnalyzeApiData, ApiResponse, GenerateApiData } from "@/lib/frontend-types";
import type { PromptGenerationOptions, PromptReplacementConfig } from "@/src/prompt-generation/types";
import type { VisualDNA } from "@/src/visual-dna";

export async function analyzeImage(file: File, context?: Record<string, string>): Promise<AnalyzeApiData> {
  const formData = new FormData();
  formData.append("image", file);

  if (context) {
    for (const [key, value] of Object.entries(context)) {
      if (value.trim().length > 0) {
        formData.append(key, value);
      }
    }
  }

  const response = await fetch("/api/analyze", {
    method: "POST",
    body: formData,
  });

  return readApiResponse<AnalyzeApiData>(response);
}

export async function generatePrompts(
  visualDNA: VisualDNA,
  replacement: PromptReplacementConfig,
  options: PromptGenerationOptions
): Promise<GenerateApiData> {
  const response = await fetch("/api/generate", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      visualDNA,
      replacement,
      options,
    }),
  });

  return readApiResponse<GenerateApiData>(response);
}

export async function exportPromptDNA(input: {
  readonly format: "json" | "markdown" | "txt";
  readonly fileName: string;
  readonly visualDNA?: VisualDNA;
  readonly promptSet?: GenerateApiData["promptSet"];
}): Promise<void> {
  const response = await fetch("/api/export", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    await readApiResponse<never>(response);
    return;
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition");
  const filename = disposition?.match(/filename="([^"]+)"/)?.[1] ?? `${input.fileName}.${input.format}`;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

async function readApiResponse<T>(response: Response): Promise<T> {
  const payload = await readResponseJson<T>(response);

  if (!payload.ok) {
    throw new Error(payload.error.message);
  }

  return payload.data;
}

async function readResponseJson<T>(response: Response): Promise<ApiResponse<T>> {
  try {
    return (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error(response.ok ? "API returned an invalid response." : `API request failed with HTTP ${response.status}.`);
  }
}
