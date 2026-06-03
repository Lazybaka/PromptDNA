"use client";

import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { AnalysisSkeleton } from "@/components/skeleton";

export function LoadingState({ label, detail }: Readonly<{ label: string; detail?: string }>): React.ReactElement {
  return (
    <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4" aria-live="polite">
      <div className="flex items-start gap-3 rounded-lg border bg-card p-4 text-sm text-muted-foreground">
        <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-primary" aria-hidden="true" />
        <div>
          <p className="font-medium text-foreground">{label}</p>
          {detail ? <p className="mt-1 leading-6">{detail}</p> : null}
        </div>
      </div>
      <AnalysisSkeleton />
    </motion.section>
  );
}
