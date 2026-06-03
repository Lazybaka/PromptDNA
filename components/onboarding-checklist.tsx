"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle2, ImagePlus, Layers3, Sparkles, X } from "lucide-react";
import { useStoredHistory } from "@/lib/use-history";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const DISMISS_KEY = "promptdna.onboarding.dismissed.v1";

export function OnboardingChecklist(): React.ReactElement | null {
  const history = useStoredHistory();
  const [dismissed, setDismissed] = React.useState(true);

  React.useEffect(() => {
    setDismissed(window.localStorage.getItem(DISMISS_KEY) === "true");
  }, []);

  const hasAnalysis = history.length > 0;
  const hasPromptSet = history.some((item) => item.promptSet.prompts.length >= 8);
  const completeCount = [hasAnalysis, hasPromptSet].filter(Boolean).length;

  if (dismissed && hasAnalysis) {
    return null;
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="surface-quiet overflow-hidden rounded-lg p-5"
      aria-labelledby="onboarding-title"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge variant="accent">First run</Badge>
            <Badge variant="outline">{completeCount}/2 complete</Badge>
          </div>
          <h2 id="onboarding-title" className="text-xl font-semibold">
            Build your first reusable visual system
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Start with one strong reference image. PromptDNA will extract the style logic, then translate it into prompts you can reuse across models.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/analysis">
              <ImagePlus className="size-4" />
              Start Analysis
            </Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Dismiss onboarding"
            onClick={() => {
              try {
                window.localStorage.setItem(DISMISS_KEY, "true");
              } catch {
                // Ignore storage pressure; the in-memory dismissal still applies.
              }

              setDismissed(true);
            }}
          >
            <X className="size-4" />
          </Button>
        </div>
      </div>

      <div className="mt-5 grid gap-3 border-t pt-4 md:grid-cols-3">
        <ChecklistItem done={hasAnalysis} icon={ImagePlus} title="Upload a reference" description="Use an ad, product shot, room, vehicle, portrait, or campaign asset." />
        <ChecklistItem done={hasPromptSet} icon={Layers3} title="Generate all formats" description="Create Universal, ChatGPT, Gemini, Midjourney, Flux, and SD prompts." />
        <ChecklistItem done={hasAnalysis} icon={Sparkles} title="Save to history" description="Completed analyses are captured locally for review and export." />
      </div>
    </motion.section>
  );
}

function ChecklistItem({
  done,
  icon: Icon,
  title,
  description,
}: Readonly<{
  done: boolean;
  icon: typeof ImagePlus;
  title: string;
  description: string;
}>): React.ReactElement {
  return (
    <div className={cn("rounded-md p-3", done ? "bg-primary/5" : "bg-background/55")}>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex size-9 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <Icon className="size-4" aria-hidden="true" />
        </div>
        {done ? <CheckCircle2 className="size-4 text-primary" aria-label="Complete" /> : null}
      </div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
    </div>
  );
}
