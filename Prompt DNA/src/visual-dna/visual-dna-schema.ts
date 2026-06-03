import type { VisualDNA } from "./types";
import { VisualDNAExtractionError } from "./types";

export interface JsonSchema {
  readonly type?: string | readonly string[];
  readonly description?: string;
  readonly enum?: readonly (string | number | boolean | null)[];
  readonly properties?: Record<string, JsonSchema>;
  readonly required?: readonly string[];
  readonly items?: JsonSchema;
  readonly additionalProperties?: boolean;
  readonly minimum?: number;
  readonly maximum?: number;
  readonly minItems?: number;
  readonly maxItems?: number;
}

const stringSchema = (description: string): JsonSchema => ({
  type: "string",
  description,
});

const booleanSchema = (description: string): JsonSchema => ({
  type: "boolean",
  description,
});

const enumSchema = (values: readonly string[], description: string): JsonSchema => ({
  type: "string",
  enum: values,
  description,
});

const stringArraySchema = (description: string, maxItems = 12): JsonSchema => ({
  type: "array",
  description,
  maxItems,
  items: {
    type: "string",
  },
});

const confidenceSchema: JsonSchema = {
  type: "object",
  description: "Confidence score with observable evidence and uncertainty.",
  additionalProperties: false,
  required: ["score", "evidence", "uncertainty"],
  properties: {
    score: {
      type: "number",
      minimum: 0,
      maximum: 1,
      description: "Confidence from 0 to 1.",
    },
    evidence: stringArraySchema("Observable evidence supporting the conclusion.", 8),
    uncertainty: stringArraySchema("What is uncertain or inferred.", 8),
  },
};

const colorSwatchSchema: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["name", "hex", "role"],
  properties: {
    name: stringSchema("Human-readable color name."),
    hex: stringSchema("Approximate hex color in #RRGGBB format."),
    role: enumSchema(
      ["dominant", "secondary", "accent", "neutral", "shadow", "highlight"],
      "Role of this color in the image."
    ),
  },
};

const reusableStyleNotes = stringArraySchema(
  "Concrete style traits that should be preserved when changing the subject.",
  10
);

export const VISUAL_DNA_JSON_SCHEMA: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "schemaVersion",
    "category",
    "summary",
    "photography",
    "lighting",
    "composition",
    "color",
    "branding",
    "products",
    "environment",
    "replaceableElements",
    "preservedStyleDirectives",
    "lockedElements",
    "flexibleElements",
    "universalStylePrompt",
    "negativePromptDirectives",
    "safetyFindings",
    "overallConfidence",
  ],
  properties: {
    schemaVersion: enumSchema(["1.0.0"], "Visual DNA schema version."),
    category: enumSchema(
      [
        "portrait",
        "fashion_photography",
        "product_photography",
        "food_photography",
        "architecture",
        "real_estate",
        "vehicle",
        "social_media_creative",
        "advertisement",
        "packaging",
        "brand_campaign",
        "cinematic_scene",
        "luxury_marketing_asset",
        "mixed",
        "unknown",
      ],
      "Dominant image category."
    ),
    summary: stringSchema("One-paragraph summary of the image's reusable visual DNA."),
    photography: {
      type: "object",
      additionalProperties: false,
      required: [
        "focalLength",
        "lens",
        "aperture",
        "angle",
        "framing",
        "shotType",
        "depthOfField",
        "perspective",
        "cameraHeight",
        "opticalTraits",
        "reusableStyleNotes",
        "confidence",
      ],
      properties: {
        focalLength: stringSchema("Estimated focal length range, e.g. 24mm, 50mm, 85mm, macro, telephoto."),
        lens: stringSchema("Estimated lens type and feel."),
        aperture: stringSchema("Estimated aperture/depth-of-field behavior."),
        angle: stringSchema("Camera angle relative to subject."),
        framing: stringSchema("How the subject is framed in the image."),
        shotType: stringSchema("Close-up, medium shot, wide shot, macro, hero shot, overhead, etc."),
        depthOfField: stringSchema("Depth-of-field and focus falloff."),
        perspective: stringSchema("Perspective compression, distortion, or spatial feel."),
        cameraHeight: stringSchema("Estimated camera height."),
        opticalTraits: stringArraySchema("Visible lens/optical characteristics.", 10),
        reusableStyleNotes,
        confidence: confidenceSchema,
      },
    },
    lighting: {
      type: "object",
      additionalProperties: false,
      required: [
        "keyLight",
        "fillLight",
        "rimLight",
        "direction",
        "softness",
        "contrast",
        "shadowBehavior",
        "highlightBehavior",
        "reflectionBehavior",
        "ambientLight",
        "reusableStyleNotes",
        "confidence",
      ],
      properties: {
        keyLight: stringSchema("Primary light source and placement."),
        fillLight: stringSchema("Fill light presence, strength, and placement."),
        rimLight: stringSchema("Rim, edge, or back light presence."),
        direction: stringSchema("Overall light direction."),
        softness: enumSchema(["hard", "semi_hard", "soft", "diffused", "mixed", "unknown"], "Light softness."),
        contrast: enumSchema(["low", "medium", "high", "unknown"], "Lighting contrast."),
        shadowBehavior: stringSchema("Shadow density, shape, and falloff."),
        highlightBehavior: stringSchema("Highlight quality and specular behavior."),
        reflectionBehavior: stringSchema("How reflective surfaces behave."),
        ambientLight: stringSchema("Ambient or practical light contribution."),
        reusableStyleNotes,
        confidence: confidenceSchema,
      },
    },
    composition: {
      type: "object",
      additionalProperties: false,
      required: [
        "symmetry",
        "leadingLines",
        "framing",
        "focalPoint",
        "subjectPlacement",
        "visualHierarchy",
        "negativeSpace",
        "depthLayering",
        "cropBehavior",
        "reusableStyleNotes",
        "confidence",
      ],
      properties: {
        symmetry: enumSchema(["none", "subtle", "partial", "strong", "unknown"], "Symmetry level."),
        leadingLines: stringArraySchema("Visible leading lines or directional cues.", 8),
        framing: stringSchema("Compositional framing logic."),
        focalPoint: stringSchema("Primary focal point."),
        subjectPlacement: stringSchema("Subject placement in the frame."),
        visualHierarchy: stringArraySchema("Ordered visual hierarchy.", 10),
        negativeSpace: stringSchema("Negative space amount and placement."),
        depthLayering: stringSchema("Foreground, midground, and background relationship."),
        cropBehavior: stringSchema("How the crop affects the subject and scene."),
        reusableStyleNotes,
        confidence: confidenceSchema,
      },
    },
    color: {
      type: "object",
      additionalProperties: false,
      required: [
        "palette",
        "grading",
        "saturation",
        "contrast",
        "temperature",
        "colorHarmony",
        "highlightTint",
        "shadowTint",
        "reusableStyleNotes",
        "confidence",
      ],
      properties: {
        palette: {
          type: "array",
          minItems: 3,
          maxItems: 8,
          description: "Approximate palette used in the image.",
          items: colorSwatchSchema,
        },
        grading: stringSchema("Color grade or post-processing style."),
        saturation: enumSchema(["muted", "low", "medium", "high", "vibrant", "unknown"], "Saturation level."),
        contrast: enumSchema(["low", "medium", "high", "unknown"], "Overall tonal contrast."),
        temperature: enumSchema(["cool", "neutral", "warm", "mixed", "unknown"], "Color temperature."),
        colorHarmony: stringSchema("Color harmony or palette relationship."),
        highlightTint: stringSchema("Tint visible in highlights."),
        shadowTint: stringSchema("Tint visible in shadows."),
        reusableStyleNotes,
        confidence: confidenceSchema,
      },
    },
    branding: {
      type: "object",
      additionalProperties: false,
      required: [
        "premiumLevel",
        "targetAudience",
        "advertisingStyle",
        "brandPersonality",
        "visualPositioning",
        "typographyNotes",
        "logoOrMarkTreatment",
        "marketingTechniques",
        "reusableStyleNotes",
        "confidence",
      ],
      properties: {
        premiumLevel: enumSchema(["budget", "mass_market", "premium", "luxury", "unknown"], "Perceived market tier."),
        targetAudience: stringArraySchema("Likely target audience signals without sensitive inference.", 8),
        advertisingStyle: stringSchema("Advertising or campaign style."),
        brandPersonality: stringArraySchema("Brand personality traits implied by visual direction.", 8),
        visualPositioning: stringSchema("How the image positions the brand/product/person."),
        typographyNotes: stringSchema("Typography presence and treatment, if visible."),
        logoOrMarkTreatment: stringSchema("Logo/mark treatment as visual traits, not exact replication instructions."),
        marketingTechniques: stringArraySchema("Marketing techniques visible in the image.", 10),
        reusableStyleNotes,
        confidence: confidenceSchema,
      },
    },
    products: {
      type: "object",
      additionalProperties: false,
      required: [
        "heroShot",
        "placement",
        "reflections",
        "scaleTreatment",
        "materials",
        "textures",
        "surfaceFinish",
        "productPositioning",
        "packagingOrLabelNotes",
        "reusableStyleNotes",
        "confidence",
      ],
      properties: {
        heroShot: booleanSchema("Whether the image treats a product/object as the central hero."),
        placement: stringSchema("Product/object placement and relationship to frame."),
        reflections: stringSchema("Reflection treatment on product and surrounding surfaces."),
        scaleTreatment: stringSchema("Scale, proximity, and dominance of the product/object."),
        materials: stringArraySchema("Visible materials.", 12),
        textures: stringArraySchema("Visible textures.", 12),
        surfaceFinish: stringSchema("Gloss, matte, metallic, glassy, soft, rough, etc."),
        productPositioning: stringSchema("Commercial positioning of the product/object."),
        packagingOrLabelNotes: stringSchema("Packaging/label visual treatment, if present."),
        reusableStyleNotes,
        confidence: confidenceSchema,
      },
    },
    environment: {
      type: "object",
      additionalProperties: false,
      required: [
        "atmosphere",
        "locationStyle",
        "props",
        "surfaces",
        "architecturalOrSetStyle",
        "timeOfDay",
        "spatialContext",
        "weatherOrSeason",
        "reusableStyleNotes",
        "confidence",
      ],
      properties: {
        atmosphere: stringSchema("Emotional and sensory atmosphere."),
        locationStyle: stringSchema("Location, set, studio, interior, exterior, or virtual style."),
        props: stringArraySchema("Important props and supporting objects.", 12),
        surfaces: stringArraySchema("Important surfaces such as wood, marble, fabric, metal, concrete.", 12),
        architecturalOrSetStyle: stringSchema("Architecture or set design style."),
        timeOfDay: stringSchema("Apparent time of day or studio equivalent."),
        spatialContext: stringSchema("Spatial relationship and scale of the environment."),
        weatherOrSeason: stringSchema("Weather/season cues, if any."),
        reusableStyleNotes,
        confidence: confidenceSchema,
      },
    },
    replaceableElements: {
      type: "array",
      maxItems: 12,
      description: "Elements that can be replaced while preserving visual style.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["target", "label", "description", "preserveWhenReplacing", "confidence"],
        properties: {
          target: enumSchema(
            ["person", "product", "brand", "vehicle", "food_item", "object", "environment"],
            "Replacement target type."
          ),
          label: stringSchema("Short label for the replaceable element."),
          description: stringSchema("Description of the replaceable element."),
          preserveWhenReplacing: stringArraySchema("Style traits to preserve when this element changes.", 8),
          confidence: confidenceSchema,
        },
      },
    },
    preservedStyleDirectives: stringArraySchema("Global visual traits to preserve.", 16),
    lockedElements: stringArraySchema("Elements that should remain unchanged when style-locking.", 16),
    flexibleElements: stringArraySchema("Elements that may adapt to a new subject.", 16),
    universalStylePrompt: stringSchema("Reusable platform-neutral style prompt."),
    negativePromptDirectives: stringArraySchema("Things to avoid when recreating this style.", 12),
    safetyFindings: {
      type: "array",
      maxItems: 10,
      description: "Safety or compliance notes.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["code", "severity", "message"],
        properties: {
          code: stringSchema("Machine-readable safety code."),
          severity: enumSchema(["low", "medium", "high"], "Severity."),
          message: stringSchema("Human-readable safety note."),
        },
      },
    },
    overallConfidence: confidenceSchema,
  },
};

export function validateVisualDNA(value: unknown): VisualDNA {
  const errors: string[] = [];

  if (!isRecord(value)) {
    throw new VisualDNAExtractionError("Gemini returned a non-object Visual DNA payload.", "INVALID_VISUAL_DNA", false, {
      errors: ["Root value must be an object."],
    });
  }

  requireString(value, "schemaVersion", errors);
  requireString(value, "category", errors);
  requireString(value, "summary", errors);
  requireObject(value, "photography", errors);
  requireObject(value, "lighting", errors);
  requireObject(value, "composition", errors);
  requireObject(value, "color", errors);
  requireObject(value, "branding", errors);
  requireObject(value, "products", errors);
  requireObject(value, "environment", errors);
  requireArray(value, "replaceableElements", errors);
  requireArray(value, "preservedStyleDirectives", errors);
  requireArray(value, "lockedElements", errors);
  requireArray(value, "flexibleElements", errors);
  requireString(value, "universalStylePrompt", errors);
  requireArray(value, "negativePromptDirectives", errors);
  requireArray(value, "safetyFindings", errors);
  requireObject(value, "overallConfidence", errors);

  for (const section of ["photography", "lighting", "composition", "color", "branding", "products", "environment"]) {
    const sectionValue = value[section];

    if (isRecord(sectionValue)) {
      requireObject(sectionValue, "confidence", errors, section);
      const confidence = sectionValue.confidence;

      if (isRecord(confidence)) {
        validateConfidence(confidence, `${section}.confidence`, errors);
      }
    }
  }

  validatePhotography(value.photography, errors);
  validateLighting(value.lighting, errors);
  validateComposition(value.composition, errors);
  validateColor(value.color, errors);
  validateBranding(value.branding, errors);
  validateProducts(value.products, errors);
  validateEnvironment(value.environment, errors);
  validateReplaceableElements(value.replaceableElements, errors);

  if (isRecord(value.overallConfidence)) {
    validateConfidence(value.overallConfidence, "overallConfidence", errors);
  }

  if (errors.length > 0) {
    throw new VisualDNAExtractionError("Gemini returned Visual DNA that failed validation.", "INVALID_VISUAL_DNA", false, {
      errors,
    });
  }

  return value as VisualDNA;
}

function validatePhotography(value: unknown, errors: string[]): void {
  if (!isRecord(value)) {
    return;
  }

  for (const key of [
    "focalLength",
    "lens",
    "aperture",
    "angle",
    "framing",
    "shotType",
    "depthOfField",
    "perspective",
    "cameraHeight",
  ]) {
    requireString(value, key, errors, "photography");
  }

  requireArray(value, "opticalTraits", errors, "photography");
  requireArray(value, "reusableStyleNotes", errors, "photography");
}

function validateLighting(value: unknown, errors: string[]): void {
  if (!isRecord(value)) {
    return;
  }

  for (const key of [
    "keyLight",
    "fillLight",
    "rimLight",
    "direction",
    "softness",
    "contrast",
    "shadowBehavior",
    "highlightBehavior",
    "reflectionBehavior",
    "ambientLight",
  ]) {
    requireString(value, key, errors, "lighting");
  }

  requireArray(value, "reusableStyleNotes", errors, "lighting");
}

function validateComposition(value: unknown, errors: string[]): void {
  if (!isRecord(value)) {
    return;
  }

  for (const key of [
    "symmetry",
    "framing",
    "focalPoint",
    "subjectPlacement",
    "negativeSpace",
    "depthLayering",
    "cropBehavior",
  ]) {
    requireString(value, key, errors, "composition");
  }

  requireArray(value, "leadingLines", errors, "composition");
  requireArray(value, "visualHierarchy", errors, "composition");
  requireArray(value, "reusableStyleNotes", errors, "composition");
}

function validateColor(value: unknown, errors: string[]): void {
  if (!isRecord(value)) {
    return;
  }

  for (const key of [
    "grading",
    "saturation",
    "contrast",
    "temperature",
    "colorHarmony",
    "highlightTint",
    "shadowTint",
  ]) {
    requireString(value, key, errors, "color");
  }

  requireArray(value, "palette", errors, "color");
  requireArray(value, "reusableStyleNotes", errors, "color");

  if (Array.isArray(value.palette)) {
    value.palette.forEach((swatch, index) => {
      if (!isRecord(swatch)) {
        errors.push(`color.palette[${index}] must be an object.`);
        return;
      }

      requireString(swatch, "name", errors, `color.palette[${index}]`);
      requireString(swatch, "hex", errors, `color.palette[${index}]`);
      requireString(swatch, "role", errors, `color.palette[${index}]`);
    });
  }
}

function validateBranding(value: unknown, errors: string[]): void {
  if (!isRecord(value)) {
    return;
  }

  for (const key of [
    "premiumLevel",
    "advertisingStyle",
    "visualPositioning",
    "typographyNotes",
    "logoOrMarkTreatment",
  ]) {
    requireString(value, key, errors, "branding");
  }

  requireArray(value, "targetAudience", errors, "branding");
  requireArray(value, "brandPersonality", errors, "branding");
  requireArray(value, "marketingTechniques", errors, "branding");
  requireArray(value, "reusableStyleNotes", errors, "branding");
}

function validateProducts(value: unknown, errors: string[]): void {
  if (!isRecord(value)) {
    return;
  }

  requireBoolean(value, "heroShot", errors, "products");

  for (const key of [
    "placement",
    "reflections",
    "scaleTreatment",
    "surfaceFinish",
    "productPositioning",
    "packagingOrLabelNotes",
  ]) {
    requireString(value, key, errors, "products");
  }

  requireArray(value, "materials", errors, "products");
  requireArray(value, "textures", errors, "products");
  requireArray(value, "reusableStyleNotes", errors, "products");
}

function validateEnvironment(value: unknown, errors: string[]): void {
  if (!isRecord(value)) {
    return;
  }

  for (const key of [
    "atmosphere",
    "locationStyle",
    "architecturalOrSetStyle",
    "timeOfDay",
    "spatialContext",
    "weatherOrSeason",
  ]) {
    requireString(value, key, errors, "environment");
  }

  requireArray(value, "props", errors, "environment");
  requireArray(value, "surfaces", errors, "environment");
  requireArray(value, "reusableStyleNotes", errors, "environment");
}

function validateReplaceableElements(value: unknown, errors: string[]): void {
  if (!Array.isArray(value)) {
    return;
  }

  value.forEach((element, index) => {
    if (!isRecord(element)) {
      errors.push(`replaceableElements[${index}] must be an object.`);
      return;
    }

    requireString(element, "target", errors, `replaceableElements[${index}]`);
    requireString(element, "label", errors, `replaceableElements[${index}]`);
    requireString(element, "description", errors, `replaceableElements[${index}]`);
    requireArray(element, "preserveWhenReplacing", errors, `replaceableElements[${index}]`);
    requireObject(element, "confidence", errors, `replaceableElements[${index}]`);

    if (isRecord(element.confidence)) {
      validateConfidence(element.confidence, `replaceableElements[${index}].confidence`, errors);
    }
  });
}

function validateConfidence(value: Record<string, unknown>, path: string, errors: string[]): void {
  if (typeof value.score !== "number" || value.score < 0 || value.score > 1) {
    errors.push(`${path}.score must be a number between 0 and 1.`);
  }

  if (!Array.isArray(value.evidence)) {
    errors.push(`${path}.evidence must be an array.`);
  }

  if (!Array.isArray(value.uncertainty)) {
    errors.push(`${path}.uncertainty must be an array.`);
  }
}

function requireString(value: Record<string, unknown>, key: string, errors: string[], prefix?: string): void {
  if (typeof value[key] !== "string") {
    errors.push(`${prefix ? `${prefix}.` : ""}${key} must be a string.`);
  }
}

function requireArray(value: Record<string, unknown>, key: string, errors: string[], prefix?: string): void {
  if (!Array.isArray(value[key])) {
    errors.push(`${prefix ? `${prefix}.` : ""}${key} must be an array.`);
  }
}

function requireBoolean(value: Record<string, unknown>, key: string, errors: string[], prefix?: string): void {
  if (typeof value[key] !== "boolean") {
    errors.push(`${prefix ? `${prefix}.` : ""}${key} must be a boolean.`);
  }
}

function requireObject(value: Record<string, unknown>, key: string, errors: string[], prefix?: string): void {
  if (!isRecord(value[key])) {
    errors.push(`${prefix ? `${prefix}.` : ""}${key} must be an object.`);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
