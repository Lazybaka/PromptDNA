"use client";

import type { StoredAnalysis } from "@/lib/frontend-types";

const HISTORY_KEY = "promptdna.history.v1";
const MAX_HISTORY_ITEMS = 24;

export function readHistory(): readonly StoredAnalysis[] {
  if (typeof window === "undefined") {
    return [];
  }

  const rawValue = window.localStorage.getItem(HISTORY_KEY);

  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue) as unknown;
    return Array.isArray(parsed) ? (parsed as StoredAnalysis[]) : [];
  } catch {
    return [];
  }
}

export function saveAnalysisToHistory(analysis: StoredAnalysis): readonly StoredAnalysis[] {
  const current = readHistory();
  const next = [analysis, ...current.filter((item) => item.id !== analysis.id)].slice(0, MAX_HISTORY_ITEMS);
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    const smallerNext = next.slice(0, Math.max(1, Math.floor(MAX_HISTORY_ITEMS / 2)));
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(smallerNext));
    } catch {
      const minimalNext = next.slice(0, 1);
      try {
        window.localStorage.setItem(HISTORY_KEY, JSON.stringify(minimalNext));
      } catch {
        window.dispatchEvent(new CustomEvent("promptdna-history-storage-pressure"));
        return [];
      }

      window.dispatchEvent(new CustomEvent("promptdna-history-storage-pressure"));
      window.dispatchEvent(new CustomEvent("promptdna-history-updated"));
      return minimalNext;
    }

    window.dispatchEvent(new CustomEvent("promptdna-history-storage-pressure"));
    window.dispatchEvent(new CustomEvent("promptdna-history-updated"));
    return smallerNext;
  }

  window.dispatchEvent(new CustomEvent("promptdna-history-updated"));
  return next;
}

export function clearHistory(): void {
  window.localStorage.removeItem(HISTORY_KEY);
  window.dispatchEvent(new CustomEvent("promptdna-history-updated"));
}

export function createStoredAnalysisId(): string {
  if (crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `analysis_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}
