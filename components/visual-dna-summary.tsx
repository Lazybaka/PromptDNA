"use client";

import { Aperture, BadgeDollarSign, Box, Camera, Lamp, LayoutGrid, MapPinned, Palette } from "lucide-react";
import type { VisualDNA } from "@/src/visual-dna";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface VisualDNASummaryProps {
  readonly visualDNA: VisualDNA;
}

const sections = [
  { key: "photography", title: "Photography", icon: Camera },
  { key: "lighting", title: "Lighting", icon: Lamp },
  { key: "composition", title: "Composition", icon: LayoutGrid },
  { key: "color", title: "Color", icon: Palette },
  { key: "branding", title: "Branding", icon: BadgeDollarSign },
  { key: "products", title: "Product", icon: Box },
  { key: "environment", title: "Environment", icon: MapPinned },
] as const;

export function VisualDNASummary({ visualDNA }: VisualDNASummaryProps): React.ReactElement {
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="accent">{visualDNA.category.replaceAll("_", " ")}</Badge>
            <Badge variant="outline">{Math.round(visualDNA.overallConfidence.score * 100)}% confidence</Badge>
          </div>
          <h2 className="text-2xl font-semibold">Extracted Visual DNA</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{visualDNA.summary}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Aperture className="size-5 text-primary" />
            Universal Style Prompt
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="rounded-lg bg-muted p-4 text-sm leading-6">{visualDNA.universalStylePrompt}</p>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <Card key={section.key} className="overflow-hidden">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Icon className="size-4 text-primary" />
                  {section.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {section.key === "photography" ? (
                  <>
                    <Fact label="Focal length" value={visualDNA.photography.focalLength} />
                    <Fact label="Lens" value={visualDNA.photography.lens} />
                    <Fact label="Aperture" value={visualDNA.photography.aperture} />
                    <Fact label="Framing" value={visualDNA.photography.framing} />
                  </>
                ) : null}
                {section.key === "lighting" ? (
                  <>
                    <Fact label="Key light" value={visualDNA.lighting.keyLight} />
                    <Fact label="Direction" value={visualDNA.lighting.direction} />
                    <Fact label="Softness" value={visualDNA.lighting.softness} />
                    <Fact label="Rim light" value={visualDNA.lighting.rimLight} />
                  </>
                ) : null}
                {section.key === "composition" ? (
                  <>
                    <Fact label="Focal point" value={visualDNA.composition.focalPoint} />
                    <Fact label="Symmetry" value={visualDNA.composition.symmetry} />
                    <Fact label="Placement" value={visualDNA.composition.subjectPlacement} />
                    <Fact label="Framing" value={visualDNA.composition.framing} />
                  </>
                ) : null}
                {section.key === "color" ? (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {visualDNA.color.palette.map((swatch) => (
                        <span
                          key={`${swatch.hex}-${swatch.role}`}
                          className="size-7 rounded-md border"
                          style={{ backgroundColor: swatch.hex }}
                          title={`${swatch.name} ${swatch.hex}`}
                        />
                      ))}
                    </div>
                    <Fact label="Grade" value={visualDNA.color.grading} />
                    <Fact label="Saturation" value={visualDNA.color.saturation} />
                    <Fact label="Contrast" value={visualDNA.color.contrast} />
                  </>
                ) : null}
                {section.key === "branding" ? (
                  <>
                    <Fact label="Premium level" value={visualDNA.branding.premiumLevel} />
                    <Fact label="Ad style" value={visualDNA.branding.advertisingStyle} />
                    <Fact label="Positioning" value={visualDNA.branding.visualPositioning} />
                  </>
                ) : null}
                {section.key === "products" ? (
                  <>
                    <Fact label="Hero shot" value={visualDNA.products.heroShot ? "yes" : "no"} />
                    <Fact label="Placement" value={visualDNA.products.placement} />
                    <Fact label="Reflections" value={visualDNA.products.reflections} />
                    <Fact label="Surface" value={visualDNA.products.surfaceFinish} />
                  </>
                ) : null}
                {section.key === "environment" ? (
                  <>
                    <Fact label="Atmosphere" value={visualDNA.environment.atmosphere} />
                    <Fact label="Location style" value={visualDNA.environment.locationStyle} />
                    <Fact label="Props" value={visualDNA.environment.props.slice(0, 4).join(", ") || "none"} />
                  </>
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

function Fact({ label, value }: Readonly<{ label: string; value: string }>): React.ReactElement {
  return (
    <div className="grid gap-1">
      <span className="text-xs uppercase text-muted-foreground">{label}</span>
      <span className="line-clamp-3 leading-5">{value}</span>
    </div>
  );
}
