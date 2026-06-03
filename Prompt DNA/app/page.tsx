"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Camera, CheckCircle2, FileJson, Layers3, Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const capabilities = [
  {
    title: "Extract visual systems",
    description: "Camera, lens, lighting, composition, color, materials, product staging, and campaign cues.",
    icon: Camera,
  },
  {
    title: "Replace the subject",
    description: "Swap people, products, vehicles, food, objects, brands, or environments while keeping the style intact.",
    icon: Wand2,
  },
  {
    title: "Generate everywhere",
    description: "Universal, ChatGPT, Gemini, Midjourney, Flux, and Stable Diffusion prompts from one analysis.",
    icon: Layers3,
  },
] as const;

export default function LandingPage(): React.ReactElement {
  return (
    <div>
      <section className="relative min-h-[calc(100svh-10rem)] overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=2400&q=85"
          alt="Editorial interior scene with refined lighting"
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-0 bg-black/58" />
        <div className="container relative flex min-h-[calc(100svh-10rem)] items-center py-12 text-white">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="max-w-4xl"
          >
            <Badge variant="accent" className="mb-5">
              Visual intelligence for AI creative teams
            </Badge>
            <h1 className="text-5xl font-semibold leading-[1.02] md:text-7xl">PromptDNA</h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-white/80">
              Upload any image and turn its photographic style, art direction, brand language, and marketing cues into reusable AI prompts.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/analysis">
                  Analyze Image
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="/dashboard">Open Dashboard</Link>
              </Button>
            </div>
            <div className="mt-10 grid max-w-3xl gap-3 sm:grid-cols-3">
              {["8 prompt formats", "Style-preserving swaps", "Gemini vision analysis"].map((item) => (
                <div key={item} className="flex items-center gap-2 rounded-md border border-white/20 bg-white/10 px-3 py-2 text-sm text-white/80 backdrop-blur">
                  <CheckCircle2 className="size-4 text-white" aria-hidden="true" />
                  {item}
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      <section className="border-y bg-background py-14">
        <div className="container grid gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:items-start">
          <div className="max-w-xl">
            <Badge variant="outline" className="mb-4">
              Production workflow
            </Badge>
            <h2 className="text-3xl font-semibold md:text-4xl">A reference image becomes a reusable creative system.</h2>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              PromptDNA separates what should stay from what can change, so teams can create variations without losing the original art direction.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {capabilities.map((item, index) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: index * 0.06 }}
                  className="rounded-lg border bg-card p-5 transition-shadow hover:shadow-panel"
                >
                  <div className="mb-5 flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-muted/50 py-16">
        <div className="container grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div className="max-w-xl">
            <Badge variant="outline" className="mb-4">
              Built for commercial visuals
            </Badge>
            <h2 className="text-3xl font-semibold md:text-4xl">From reference image to reusable campaign language.</h2>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              PromptDNA reads the craft behind a visual: how the light wraps, how the product is staged, how the brand feels, and how the scene sells.
            </p>
          </div>
          <div className="rounded-lg border bg-card p-4 shadow-panel">
            <div className="mb-4 flex items-center justify-between gap-3 border-b pb-4">
              <div>
                <p className="text-sm font-semibold">Prompt Set</p>
                <p className="text-xs text-muted-foreground">Luxury asset reference</p>
              </div>
              <Badge variant="accent">Ready</Badge>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {["Universal Prompt", "ChatGPT JSON", "Midjourney", "Stable Diffusion"].map((item, index) => (
                <div key={item} className="border-b p-4 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
                  <div className="mb-3 flex items-center gap-2">
                    {index === 1 ? <FileJson className="size-4 text-primary" /> : <Sparkles className="size-4 text-accent" />}
                    <p className="text-sm font-medium">{item}</p>
                  </div>
                  <div className="space-y-2" aria-hidden="true">
                    <div className="h-2 rounded-sm bg-muted" />
                    <div className="h-2 w-5/6 rounded-sm bg-muted" />
                    <div className="h-2 w-3/5 rounded-sm bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
