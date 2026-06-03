import type { VisualDNA } from "@/src/visual-dna";
import type { GeneratedPromptSet } from "@/src/prompt-generation/types";

export type ExportFormat = "json" | "markdown" | "txt";

export interface ExportRequest {
  readonly format: ExportFormat;
  readonly visualDNA?: VisualDNA;
  readonly promptSet?: GeneratedPromptSet;
  readonly fileName?: string;
}

export interface ExportResult {
  readonly body: string;
  readonly bytes: number;
  readonly contentType: string;
  readonly fileName: string;
}
