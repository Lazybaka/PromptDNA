"use client";

const THUMBNAIL_MAX_SIZE = 720;
const THUMBNAIL_QUALITY = 0.78;

export async function createHistoryThumbnail(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await loadImage(objectUrl);
    const scale = Math.min(1, THUMBNAIL_MAX_SIZE / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");

    if (!context) {
      return fallbackThumbnail();
    }

    context.drawImage(image, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", THUMBNAIL_QUALITY);
  } catch {
    return fallbackThumbnail();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load image."));
    image.src = src;
  });
}

function fallbackThumbnail(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="480" viewBox="0 0 720 480"><rect width="720" height="480" fill="#13201f"/><circle cx="360" cy="215" r="54" fill="#5dd3c7" opacity="0.55"/><text x="360" y="310" text-anchor="middle" font-family="Arial, sans-serif" font-size="28" fill="#f7f4ed">PromptDNA</text></svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}
