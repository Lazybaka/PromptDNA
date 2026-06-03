"use client";

import * as React from "react";
import { readHistory } from "@/lib/history-store";
import type { StoredAnalysis } from "@/lib/frontend-types";

export function useStoredHistory(): readonly StoredAnalysis[] {
  const [history, setHistory] = React.useState<readonly StoredAnalysis[]>([]);

  React.useEffect(() => {
    const refresh = () => setHistory(readHistory());
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("promptdna-history-updated", refresh);

    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("promptdna-history-updated", refresh);
    };
  }, []);

  return history;
}
