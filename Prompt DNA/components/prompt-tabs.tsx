"use client";

import * as React from "react";
import { Check, Clipboard, Download } from "lucide-react";
import type { GenerateApiData } from "@/lib/frontend-types";
import { exportPromptDNA } from "@/lib/client-api";
import type { VisualDNA } from "@/src/visual-dna";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface PromptTabsProps {
  readonly promptSet: GenerateApiData["promptSet"];
  readonly visualDNA: VisualDNA;
  readonly fileName: string;
}

export function PromptTabs({ promptSet, visualDNA, fileName }: PromptTabsProps): React.ReactElement {
  const [copiedType, setCopiedType] = React.useState<string | null>(null);
  const firstPrompt = promptSet.prompts[0];

  const copyPrompt = React.useCallback(async (type: string, content: string) => {
    await navigator.clipboard.writeText(content);
    setCopiedType(type);
    window.setTimeout(() => setCopiedType(null), 1600);
  }, []);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Generated Prompts</CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">{promptSet.replacementSummary}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => exportPromptDNA({ format: "json", fileName, visualDNA, promptSet })}
          >
            <Download className="size-4" />
            JSON
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => exportPromptDNA({ format: "markdown", fileName, visualDNA, promptSet })}
          >
            <Download className="size-4" />
            MD
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => exportPromptDNA({ format: "txt", fileName, visualDNA, promptSet })}
          >
            <Download className="size-4" />
            TXT
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {firstPrompt ? (
          <Tabs defaultValue={firstPrompt.type}>
            <TabsList className="w-full justify-start">
              {promptSet.prompts.map((prompt) => (
                <TabsTrigger key={prompt.type} value={prompt.type}>
                  {formatPromptType(prompt.type)}
                </TabsTrigger>
              ))}
            </TabsList>

            {promptSet.prompts.map((prompt) => (
              <TabsContent key={prompt.type} value={prompt.type}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-medium">{prompt.title}</h3>
                    <p className="text-xs text-muted-foreground">{prompt.format.toUpperCase()}</p>
                  </div>
                  <Button type="button" size="sm" onClick={() => copyPrompt(prompt.type, prompt.content)}>
                    {copiedType === prompt.type ? <Check className="size-4" /> : <Clipboard className="size-4" />}
                    {copiedType === prompt.type ? "Copied" : "Copy"}
                  </Button>
                </div>
                <pre className="max-h-[520px] overflow-auto rounded-lg border bg-muted p-4 text-sm leading-6">
                  <code>{formatPromptContent(prompt.content, prompt.format)}</code>
                </pre>
                {prompt.negativePrompt.trim().length > 0 ? (
                  <div className="mt-4 rounded-lg border bg-card p-4">
                    <p className="mb-2 text-xs font-medium uppercase text-muted-foreground">Negative Prompt</p>
                    <p className="text-sm leading-6">{prompt.negativePrompt}</p>
                  </div>
                ) : null}
              </TabsContent>
            ))}
          </Tabs>
        ) : (
          <p className="text-sm text-muted-foreground">No prompts generated yet.</p>
        )}
      </CardContent>
    </Card>
  );
}

function formatPromptType(type: string): string {
  return type
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
    .replace("Json", "JSON");
}

function formatPromptContent(content: string, format: string): string {
  if (format !== "json") {
    return content;
  }

  try {
    return JSON.stringify(JSON.parse(content), null, 2);
  } catch {
    return content;
  }
}
