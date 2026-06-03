"use client";

import { motion } from "framer-motion";
import { Check, Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export type AnalysisProgressStatus = "idle" | "analyzing" | "generating" | "complete";

const steps = [
  { id: "upload", label: "Upload" },
  { id: "analyzing", label: "Extract DNA" },
  { id: "generating", label: "Generate prompts" },
  { id: "complete", label: "Ready" },
] as const;

export function AnalysisProgress({ status }: Readonly<{ status: AnalysisProgressStatus }>): React.ReactElement {
  const activeIndex = status === "idle" ? 0 : status === "analyzing" ? 1 : status === "generating" ? 2 : 3;

  return (
    <div className="rounded-lg border bg-card p-4" aria-label="Analysis progress">
      <div className="flex items-center justify-between gap-2">
        {steps.map((step, index) => {
          const complete = index < activeIndex || status === "complete";
          const active = index === activeIndex && status !== "complete";
          return (
            <div key={step.id} className="flex min-w-0 flex-1 items-center gap-2">
              <div
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-md border text-xs font-semibold transition-colors",
                  complete && "border-primary bg-primary text-primary-foreground",
                  active && "border-primary/40 bg-primary/10 text-primary",
                  !complete && !active && "bg-background text-muted-foreground"
                )}
              >
                {complete ? <Check className="size-4" aria-hidden="true" /> : active ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : index + 1}
              </div>
              <span className={cn("hidden truncate text-xs font-medium text-muted-foreground sm:block", (active || complete) && "text-foreground")}>{step.label}</span>
              {index < steps.length - 1 ? (
                <div className="relative mx-1 hidden h-px flex-1 bg-border sm:block">
                  {(complete || active) && (
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: complete ? "100%" : "55%" }}
                      className="absolute inset-y-0 left-0 bg-primary"
                    />
                  )}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground" role="status" aria-live="polite">
        <Sparkles className="size-3 text-accent" aria-hidden="true" />
        {status === "idle" ? "Configure your reference and replacement target." : null}
        {status === "analyzing" ? "Reading camera, light, composition, color, brand, product, and environment signals." : null}
        {status === "generating" ? "Translating the extracted Visual DNA into platform-specific prompts." : null}
        {status === "complete" ? "Prompt set is ready to copy, export, or review in history." : null}
      </p>
    </div>
  );
}
