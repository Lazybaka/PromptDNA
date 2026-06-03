"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { AlertCircle, ArrowRight, BrainCircuit, ImageIcon, RotateCcw, SlidersHorizontal, Sparkles } from "lucide-react";
import { analyzeImage, generatePrompts } from "@/lib/client-api";
import type { GenerateApiData } from "@/lib/frontend-types";
import { createStoredAnalysisId, saveAnalysisToHistory } from "@/lib/history-store";
import { createHistoryThumbnail } from "@/lib/image-utils";
import { ALL_PROMPT_OUTPUT_TYPES, type PromptLength, type ReplacementTarget, type StyleLockLevel } from "@/src/prompt-generation/types";
import type { VisualDNA } from "@/src/visual-dna";
import { AnalysisProgress } from "@/components/analysis-progress";
import { EmptyState } from "@/components/empty-state";
import { LoadingState } from "@/components/loading-state";
import { PromptTabs } from "@/components/prompt-tabs";
import { UploadDropzone, type SelectedImage } from "@/components/upload-dropzone";
import { VisualDNASummary } from "@/components/visual-dna-summary";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type WorkflowStatus = "idle" | "analyzing" | "generating" | "complete";

const replacementTargets: readonly { readonly value: ReplacementTarget; readonly label: string }[] = [
  { value: "none", label: "No replacement" },
  { value: "person", label: "Person" },
  { value: "product", label: "Product" },
  { value: "brand", label: "Brand" },
  { value: "vehicle", label: "Vehicle" },
  { value: "food_item", label: "Food item" },
  { value: "object", label: "Object" },
  { value: "environment", label: "Environment" },
];

export default function AnalysisPage(): React.ReactElement {
  const [selectedImage, setSelectedImage] = React.useState<SelectedImage | null>(null);
  const [replacementTarget, setReplacementTarget] = React.useState<ReplacementTarget>("none");
  const [replacementDescription, setReplacementDescription] = React.useState("");
  const [styleLockLevel, setStyleLockLevel] = React.useState<StyleLockLevel>("medium");
  const [promptLength, setPromptLength] = React.useState<PromptLength>("detailed");
  const [projectName, setProjectName] = React.useState("");
  const [visualDNA, setVisualDNA] = React.useState<VisualDNA | null>(null);
  const [promptData, setPromptData] = React.useState<GenerateApiData | null>(null);
  const [status, setStatus] = React.useState<WorkflowStatus>("idle");
  const [error, setError] = React.useState<string | null>(null);

  const isBusy = status === "analyzing" || status === "generating";
  const canAnalyze = Boolean(selectedImage) && !isBusy;
  const selectedImageRef = React.useRef<SelectedImage | null>(null);
  const mountedRef = React.useRef(false);

  React.useEffect(() => {
    selectedImageRef.current = selectedImage;
  }, [selectedImage]);

  React.useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      if (selectedImageRef.current) {
        URL.revokeObjectURL(selectedImageRef.current.previewUrl);
      }
    };
  }, []);

  const changeSelectedImage = React.useCallback((nextImage: SelectedImage | null) => {
    setSelectedImage((currentImage) => {
      if (currentImage?.previewUrl && currentImage.previewUrl !== nextImage?.previewUrl) {
        URL.revokeObjectURL(currentImage.previewUrl);
      }

      selectedImageRef.current = nextImage;
      return nextImage;
    });
  }, []);

  const runAnalysis = React.useCallback(async () => {
    if (!selectedImage) {
      setError("Choose an image before starting analysis.");
      return;
    }

    if (replacementTarget !== "none" && replacementDescription.trim().length === 0) {
      setError("Describe the replacement target before generating prompts.");
      return;
    }

    setError(null);
    setVisualDNA(null);
    setPromptData(null);

    try {
      setStatus("analyzing");
      const analysis = await analyzeImage(selectedImage.file, {
        userGoal: "Extract reusable visual DNA and prompt-ready style information.",
        replacementIntent: replacementTarget === "none" ? "" : replacementDescription,
      });

      if (!mountedRef.current) {
        return;
      }

      setVisualDNA(analysis.visualDNA);
      setStatus("generating");

      const replacement = {
        target: replacementTarget,
        description: replacementDescription.trim(),
        preserveOriginalLayout: styleLockLevel === "exact_layout" || styleLockLevel === "strong",
        adaptEnvironmentToReplacement: replacementTarget === "environment",
        lockedElements: analysis.visualDNA.lockedElements,
        flexibleElements: analysis.visualDNA.flexibleElements,
      };

      const generated = await generatePrompts(analysis.visualDNA, replacement, {
        styleLockLevel,
        promptLength,
        includeNegativePrompt: true,
        outputTypes: ALL_PROMPT_OUTPUT_TYPES,
      });

      if (!mountedRef.current) {
        return;
      }

      setPromptData(generated);
      setStatus("complete");

      const historyThumbnail = await createHistoryThumbnail(selectedImage.file);

      saveAnalysisToHistory({
        id: createStoredAnalysisId(),
        title: projectName.trim() || selectedImage.file.name,
        imagePreviewUrl: historyThumbnail,
        imageName: selectedImage.file.name,
        category: analysis.visualDNA.category,
        createdAt: new Date().toISOString(),
        visualDNA: analysis.visualDNA,
        promptSet: generated.promptSet,
        replacement,
      });
    } catch (caughtError) {
      if (!mountedRef.current) {
        return;
      }

      setStatus("idle");
      setError(caughtError instanceof Error ? caughtError.message : "Analysis failed.");
    }
  }, [projectName, promptLength, replacementDescription, replacementTarget, selectedImage, styleLockLevel]);

  const resetWorkspace = React.useCallback(() => {
    changeSelectedImage(null);
    setReplacementTarget("none");
    setReplacementDescription("");
    setStyleLockLevel("medium");
    setPromptLength("detailed");
    setProjectName("");
    setVisualDNA(null);
    setPromptData(null);
    setStatus("idle");
    setError(null);
  }, [changeSelectedImage]);

  return (
    <div className="min-h-[calc(100svh-4rem)] bg-muted/25 py-8">
      <div className="container space-y-8">
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-3">
          <Badge variant="outline" className="w-fit">
            Analysis Studio
          </Badge>
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-3xl font-semibold md:text-4xl">Extract Visual DNA</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                Upload a reference image, lock its style, and generate prompt formats for your next creative variation.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="lg" disabled={isBusy} onClick={resetWorkspace}>
                <RotateCcw className="size-4" />
                Reset
              </Button>
              <Button type="button" size="lg" disabled={!canAnalyze} onClick={runAnalysis}>
                {isBusy ? "Processing" : "Analyze"}
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </div>
        </motion.section>

        <AnalysisProgress status={status} />

        <section className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <UploadDropzone value={selectedImage} onChange={changeSelectedImage} disabled={isBusy} />

          <Card className="self-start">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <SlidersHorizontal className="size-5 text-primary" />
                Prompt Controls
              </CardTitle>
              <CardDescription>Choose what changes while the visual style stays locked.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium" htmlFor="projectName">
                  Project name
                </label>
                <Input
                  id="projectName"
                  value={projectName}
                  disabled={isBusy}
                  placeholder="Luxury watch campaign"
                  onChange={(event) => setProjectName(event.target.value)}
                />
              </div>

              <div className="grid gap-2">
                <label className="text-sm font-medium" htmlFor="replacementTarget">
                  Replacement target
                </label>
                <Select
                  id="replacementTarget"
                  value={replacementTarget}
                  disabled={isBusy}
                  onChange={(event) => setReplacementTarget(event.target.value as ReplacementTarget)}
                >
                  {replacementTargets.map((target) => (
                    <option key={target.value} value={target.value}>
                      {target.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid gap-2">
                <label className="text-sm font-medium" htmlFor="replacementDescription">
                  Replacement description
                </label>
                <Textarea
                  id="replacementDescription"
                  value={replacementDescription}
                  disabled={isBusy || replacementTarget === "none"}
                  placeholder="Replace the hero product with a brushed titanium smartwatch on the same reflective surface."
                  aria-describedby="replacementHelp"
                  onChange={(event) => setReplacementDescription(event.target.value)}
                />
                <p id="replacementHelp" className="text-xs leading-5 text-muted-foreground">
                  Keep this specific. The strongest outputs name material, scale, setting, and any brand-safe constraints.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-2">
                  <label className="text-sm font-medium" htmlFor="styleLock">
                    Style lock
                  </label>
                  <Select
                    id="styleLock"
                    value={styleLockLevel}
                    disabled={isBusy}
                    onChange={(event) => setStyleLockLevel(event.target.value as StyleLockLevel)}
                  >
                    <option value="light">Light</option>
                    <option value="medium">Medium</option>
                    <option value="strong">Strong</option>
                    <option value="exact_layout">Exact layout</option>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <label className="text-sm font-medium" htmlFor="promptLength">
                    Prompt length
                  </label>
                  <Select
                    id="promptLength"
                    value={promptLength}
                    disabled={isBusy}
                    onChange={(event) => setPromptLength(event.target.value as PromptLength)}
                  >
                    <option value="short">Short</option>
                    <option value="medium">Medium</option>
                    <option value="detailed">Detailed</option>
                  </Select>
                </div>
              </div>

              <div className="rounded-lg border bg-muted/50 p-4">
                <p className="mb-2 flex items-center gap-2 text-sm font-medium">
                  <Sparkles className="size-4 text-accent" />
                  Style lock behavior
                </p>
                <p className="text-xs leading-5 text-muted-foreground">
                  Medium preserves the core look. Strong keeps composition, lighting, and color closer. Exact layout is best for product swaps and campaign variations.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {error ? (
          <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive" role="alert">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p>{error}</p>
          </div>
        ) : null}

        {status === "analyzing" ? (
          <LoadingState
            label="Extracting Visual DNA"
            detail="Gemini is reading photography, lighting, composition, color, brand, product, and environment signals."
          />
        ) : null}
        {status === "generating" ? (
          <LoadingState
            label="Generating prompt formats"
            detail="Creating Universal, ChatGPT, Gemini, Midjourney, Flux, and Stable Diffusion outputs from the extracted style system."
          />
        ) : null}

        {!visualDNA && status === "idle" ? (
          selectedImage ? (
            <EmptyState
              icon={BrainCircuit}
              title="Ready for a reference image"
              description="The analysis output will appear here with reusable style attributes, replacement guidance, and platform-specific prompts."
              actionLabel="Start Analysis"
              onAction={runAnalysis}
            />
          ) : (
            <EmptyState
              icon={BrainCircuit}
              title="Ready for a reference image"
              description="The analysis output will appear here with reusable style attributes, replacement guidance, and platform-specific prompts."
            />
          )
        ) : null}

        {visualDNA ? <VisualDNASummary visualDNA={visualDNA} /> : null}

        {promptData && visualDNA ? (
          <PromptTabs promptSet={promptData.promptSet} visualDNA={visualDNA} fileName={projectName.trim() || selectedImage?.file.name || "promptdna"} />
        ) : null}

        {selectedImage && !isBusy ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ImageIcon className="size-3" />
            <span>{selectedImage.file.name}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
