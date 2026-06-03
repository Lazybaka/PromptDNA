"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { ImagePlus, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface SelectedImage {
  readonly file: File;
  readonly previewUrl: string;
}

interface UploadDropzoneProps {
  readonly value: SelectedImage | null;
  readonly onChange: (image: SelectedImage | null) => void;
  readonly disabled?: boolean;
}

const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/heic", "image/heif"];
const MAX_CLIENT_UPLOAD_BYTES = 18 * 1024 * 1024;

export function UploadDropzone({ value, onChange, disabled = false }: UploadDropzoneProps): React.ReactElement {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inputId = React.useId();

  const readFile = React.useCallback(
    (file: File) => {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        setError("Upload a PNG, JPG, WebP, HEIC, or HEIF image.");
        return;
      }

      if (file.size > MAX_CLIENT_UPLOAD_BYTES) {
        setError("Upload an image smaller than 18 MB.");
        return;
      }

      setError(null);
      onChange({
        file,
        previewUrl: URL.createObjectURL(file),
      });
    },
    [onChange]
  );

  const handleFiles = React.useCallback(
    (files: FileList | null) => {
      const file = files?.[0];

      if (file) {
        readFile(file);
      }
    },
    [readFile]
  );

  return (
    <div className="space-y-3">
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        className="sr-only"
        disabled={disabled}
        aria-describedby={error ? `${inputId}-error` : `${inputId}-help`}
        onChange={(event) => {
          handleFiles(event.target.files);
          event.currentTarget.value = "";
        }}
      />
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) {
            setIsDragging(true);
          }
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);

          if (!disabled) {
            handleFiles(event.dataTransfer.files);
          }
        }}
        className={cn(
          "relative flex min-h-[320px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-lg border border-dashed bg-card p-6 text-center transition-colors",
          isDragging && "border-primary bg-primary/5",
          disabled && "cursor-not-allowed opacity-70"
        )}
      >
        {value ? (
          <>
            <img src={value.previewUrl} alt="Uploaded preview" className="absolute inset-0 size-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            <div className="relative mt-auto flex w-full items-end justify-between gap-3 text-left text-white">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{value.file.name}</p>
                <p className="text-xs text-white/70">{formatBytes(value.file.size)}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={(event) => {
                    event.stopPropagation();
                    inputRef.current?.click();
                  }}
                >
                  Replace
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={(event) => {
                    event.stopPropagation();
                    onChange(null);
                  }}
                >
                  <X className="size-4" />
                  Remove
                </Button>
              </div>
            </div>
          </>
        ) : (
          <label
            htmlFor={inputId}
            tabIndex={disabled ? -1 : 0}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                inputRef.current?.click();
              }
            }}
            className="mx-auto flex max-w-sm cursor-pointer flex-col items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="mb-5 flex size-14 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <UploadCloud className="size-7" />
            </div>
            <p className="text-base font-semibold">Drop an image to extract its Visual DNA</p>
            <p id={`${inputId}-help`} className="mt-2 text-sm leading-6 text-muted-foreground">
              Portraits, products, food, architecture, vehicles, ads, packaging, and campaign imagery.
            </p>
            <span className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-background px-4 py-2 text-sm font-medium">
              <ImagePlus className="size-4" />
              Choose Image
            </span>
          </label>
        )}
      </motion.div>

      {error ? (
        <p id={`${inputId}-error`} className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
