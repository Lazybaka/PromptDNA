import { AppError } from "@/src/server/errors";
import type { ExportFormat, ExportRequest, ExportResult } from "./types";

export function createPromptDNAExport(request: ExportRequest): ExportResult {
  if (!request.visualDNA && !request.promptSet) {
    throw new AppError("At least one of visualDNA or promptSet is required for export.", "VALIDATION_FAILED", 422);
  }

  const safeBaseName = sanitizeFileName(request.fileName ?? "promptdna-export");

  if (request.format === "json") {
    const body = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        visualDNA: request.visualDNA,
        promptSet: request.promptSet,
      },
      null,
      2
    );

    return {
      body,
      bytes: byteLength(body),
      contentType: "application/json; charset=utf-8",
      fileName: `${safeBaseName}.json`,
    };
  }

  if (request.format === "markdown") {
    const body = toMarkdown(request);

    return {
      body,
      bytes: byteLength(body),
      contentType: "text/markdown; charset=utf-8",
      fileName: `${safeBaseName}.md`,
    };
  }

  if (request.format === "txt") {
    const body = toPlainText(request);

    return {
      body,
      bytes: byteLength(body),
      contentType: "text/plain; charset=utf-8",
      fileName: `${safeBaseName}.txt`,
    };
  }

  assertNever(request.format);
}

function toMarkdown(request: ExportRequest): string {
  const chunks: string[] = ["# PromptDNA Export", "", `Exported: ${new Date().toISOString()}`, ""];

  if (request.visualDNA) {
    chunks.push("## Visual DNA", "");
    chunks.push(`Category: ${request.visualDNA.category}`, "");
    chunks.push(request.visualDNA.summary, "");
    chunks.push("### Preserved Style Directives", "");
    chunks.push(...request.visualDNA.preservedStyleDirectives.map((item) => `- ${item}`), "");
    chunks.push("### Universal Style Prompt", "");
    chunks.push(request.visualDNA.universalStylePrompt, "");
  }

  if (request.promptSet) {
    chunks.push("## Generated Prompts", "");
    chunks.push(request.promptSet.replacementSummary, "");

    for (const prompt of request.promptSet.prompts) {
      chunks.push(`### ${prompt.title}`, "");
      chunks.push("```");
      chunks.push(escapeMarkdownFence(prompt.content));
      chunks.push("```", "");

      if (prompt.negativePrompt.trim().length > 0) {
        chunks.push("Negative prompt:", "");
        chunks.push("```");
        chunks.push(escapeMarkdownFence(prompt.negativePrompt));
        chunks.push("```", "");
      }
    }

    if (request.promptSet.warnings.length > 0) {
      chunks.push("## Warnings", "");
      chunks.push(...request.promptSet.warnings.map((warning) => `- ${warning}`), "");
    }
  }

  return `${chunks.join("\n").trim()}\n`;
}

function toPlainText(request: ExportRequest): string {
  const chunks: string[] = ["PromptDNA Export", `Exported: ${new Date().toISOString()}`, ""];

  if (request.visualDNA) {
    chunks.push("VISUAL DNA", "");
    chunks.push(`Category: ${request.visualDNA.category}`);
    chunks.push(request.visualDNA.summary, "");
    chunks.push("Preserved Style Directives:");
    chunks.push(...request.visualDNA.preservedStyleDirectives.map((item) => `- ${item}`), "");
    chunks.push("Universal Style Prompt:");
    chunks.push(request.visualDNA.universalStylePrompt, "");
  }

  if (request.promptSet) {
    chunks.push("GENERATED PROMPTS", "");
    chunks.push(request.promptSet.replacementSummary, "");

    for (const prompt of request.promptSet.prompts) {
      chunks.push(prompt.title);
      chunks.push(prompt.content, "");

      if (prompt.negativePrompt.trim().length > 0) {
        chunks.push("Negative prompt:");
        chunks.push(prompt.negativePrompt, "");
      }
    }

    if (request.promptSet.warnings.length > 0) {
      chunks.push("Warnings:");
      chunks.push(...request.promptSet.warnings.map((warning) => `- ${warning}`), "");
    }
  }

  return `${chunks.join("\n").trim()}\n`;
}

function sanitizeFileName(fileName: string): string {
  const normalized = fileName.trim().replace(/\.[a-z0-9]+$/i, "");
  const safe = normalized.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return safe.length > 0 ? safe.slice(0, 120) : "promptdna-export";
}

function byteLength(value: string): number {
  return new TextEncoder().encode(value).byteLength;
}

function escapeMarkdownFence(value: string): string {
  return value.replaceAll("```", "`\u200b``");
}

function assertNever(value: never): never {
  throw new AppError(`Unsupported export format: ${String(value)}`, "EXPORT_FAILED", 500);
}

export const EXPORT_FORMATS = ["json", "markdown", "txt"] as const satisfies readonly ExportFormat[];
