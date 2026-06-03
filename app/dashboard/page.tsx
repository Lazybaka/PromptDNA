"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Clock, CopyCheck, ImageIcon, Layers3, Plus, Search } from "lucide-react";
import { useStoredHistory } from "@/lib/use-history";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { OnboardingChecklist } from "@/components/onboarding-checklist";

export default function DashboardPage(): React.ReactElement {
  const history = useStoredHistory();
  const promptCount = history.reduce((total, item) => total + item.promptSet.prompts.length, 0);
  const latest = history.slice(0, 4);

  return (
    <div className="dashboard-grid min-h-[calc(100svh-4rem)] py-8">
      <div className="container space-y-8">
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <Badge variant="outline" className="mb-3">
              Workspace
            </Badge>
            <h1 className="text-3xl font-semibold md:text-4xl">Creative Intelligence Dashboard</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
              Track extracted Visual DNA, generated prompt sets, and recent creative references.
            </p>
          </div>
          <Button asChild size="lg">
            <Link href="/analysis">
              <Plus className="size-4" />
              New Analysis
            </Link>
          </Button>
        </motion.section>

        <OnboardingChecklist />

        <section className="grid gap-4 md:grid-cols-3">
          <StatCard icon={ImageIcon} label="Images analyzed" value={history.length.toString()} />
          <StatCard icon={CopyCheck} label="Prompts generated" value={promptCount.toString()} />
          <StatCard icon={Layers3} label="Output formats" value="8" />
        </section>

        <section className="grid gap-6 lg:grid-cols-[1fr_0.75fr]">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-semibold">Recent Analyses</h2>
              <Button asChild variant="outline" size="sm">
                <Link href="/history">
                  View History
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
            {latest.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {latest.map((item, index) => (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.04 }}
                    className="overflow-hidden rounded-lg border bg-card transition-shadow hover:shadow-panel"
                  >
                    <img src={item.imagePreviewUrl} alt={item.title} className="h-40 w-full object-cover" loading="lazy" />
                    <div className="space-y-2 p-4">
                      <Badge variant="secondary">{item.category.replaceAll("_", " ")}</Badge>
                      <h3 className="line-clamp-2 text-sm font-semibold">{item.title}</h3>
                      <p className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="size-3" />
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </motion.article>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Search}
                title="No analyses yet"
                description="Your first uploaded reference will appear here with its category, prompts, and export-ready Visual DNA."
              />
            )}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Workflow</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {["Upload an image", "Extract Visual DNA", "Choose replacement target", "Generate prompt formats", "Export the prompt set"].map((step, index) => (
                <div key={step} className="flex items-center gap-3 rounded-lg border bg-background p-3 text-sm">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold text-primary">{index + 1}</span>
                  {step}
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: Readonly<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}>): React.ReactElement {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-5">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-semibold">{value}</p>
        </div>
        <div className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-5" />
        </div>
      </CardContent>
    </Card>
  );
}
