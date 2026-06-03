"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Calendar, Copy, Download, FolderClock, Search, Trash2 } from "lucide-react";
import { clearHistory } from "@/lib/history-store";
import { useStoredHistory } from "@/lib/use-history";
import { exportPromptDNA } from "@/lib/client-api";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function ProjectHistoryPage(): React.ReactElement {
  const router = useRouter();
  const history = useStoredHistory();
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");
  const filteredHistory = React.useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return history;
    }

    return history.filter((item) =>
      [item.title, item.category, item.imageName, item.visualDNA.summary].some((value) => value.toLowerCase().includes(normalizedQuery))
    );
  }, [history, query]);

  const copyUniversalPrompt = React.useCallback(async (id: string, content: string) => {
    await navigator.clipboard.writeText(content);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  }, []);

  return (
    <div className="min-h-[calc(100svh-4rem)] py-8">
      <div className="container space-y-8">
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <Badge variant="outline" className="mb-3">
              Project History
            </Badge>
            <h1 className="text-3xl font-semibold md:text-4xl">Saved Analyses</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
              Review previous Visual DNA extractions, copy their universal prompts, or export full prompt sets.
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild>
              <Link href="/analysis">New Analysis</Link>
            </Button>
            <Button type="button" variant="outline" disabled={history.length === 0} onClick={clearHistory}>
              <Trash2 className="size-4" />
              Clear
            </Button>
          </div>
        </motion.section>

        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={query}
            aria-label="Search project history"
            placeholder="Search by project, category, file, or summary"
            className="pl-9"
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        {filteredHistory.length > 0 ? (
          <section className="grid gap-4 lg:grid-cols-2">
            {filteredHistory.map((item, index) => {
              const universalPrompt = item.promptSet.prompts.find((prompt) => prompt.type === "universal_prompt")?.content ?? item.visualDNA.universalStylePrompt;

              return (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.035 }}
                  className="overflow-hidden rounded-lg border bg-card shadow-sm"
                >
                  <div className="grid sm:grid-cols-[220px_1fr]">
                    <img src={item.imagePreviewUrl} alt={item.title} className="h-56 w-full object-cover sm:h-full" loading="lazy" />
                    <div className="min-w-0">
                      <CardHeader>
                        <div className="mb-2 flex flex-wrap gap-2">
                          <Badge variant="secondary">{item.category.replaceAll("_", " ")}</Badge>
                          <Badge variant="outline">{item.promptSet.prompts.length} prompts</Badge>
                        </div>
                        <CardTitle className="line-clamp-2">{item.title}</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">{item.visualDNA.summary}</p>
                        <p className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Calendar className="size-3" />
                          {new Date(item.createdAt).toLocaleString()}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Button type="button" size="sm" variant="outline" onClick={() => copyUniversalPrompt(item.id, universalPrompt)}>
                            <Copy className="size-4" />
                            {copiedId === item.id ? "Copied" : "Copy Universal"}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              exportPromptDNA({
                                format: "markdown",
                                fileName: item.title,
                                visualDNA: item.visualDNA,
                                promptSet: item.promptSet,
                              })
                            }
                          >
                            <Download className="size-4" />
                            Export
                          </Button>
                        </div>
                      </CardContent>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </section>
        ) : (
          <EmptyState
            icon={FolderClock}
            title={history.length > 0 ? "No matching analyses" : "No saved analyses"}
            description={
              history.length > 0
                ? "Try a different project name, category, file name, or visual description."
                : "Completed analyses are saved locally in this browser so you can revisit, copy, and export prompt sets."
            }
            actionLabel="Analyze Image"
            onAction={() => {
              router.push("/analysis");
            }}
          />
        )}
      </div>
    </div>
  );
}
