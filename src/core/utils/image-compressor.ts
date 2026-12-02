export interface ImageCompressOptions {
  readonly maxBytes?: number;
  readonly maxDimension?: number;
  readonly preferredMimeType?: "image/webp" | "image/jpeg";
}

export interface CompressedImageResult {
  readonly dataUrl: string;
  readonly byteLength: number;
  readonly originalByteLength: number;
  readonly wasCompressed: boolean;
}

const DEFAULT_MAX_BYTES = 100 * 1024;
const DEFAULT_MAX_DIMENSION = 1280;
const SCALE_FACTORS = [1, 0.75, 0.55, 0.4, 0.25, 0.15] as const;

/**
 * Calculates the decoded binary byte length of a base64 Data URL.
 */
export function estimateBase64ByteLength(dataUrl: string): number {
  const commaIndex = dataUrl.indexOf(",");
  if (commaIndex === -1) return 0;
  const base64 = dataUrl.slice(commaIndex + 1).trim();
  if (base64.length === 0) return 0;

  let padding = 0;
  if (base64.endsWith("==")) {
    padding = 2;
  } else if (base64.endsWith("=")) {
    padding = 1;
  }
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to read image file."));
      }
    };
    reader.onerror = () => {
      reject(new Error("Failed to read image file."));
    };
    reader.readAsDataURL(file);
  });
}

function loadImageElement(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to decode image."));
    img.src = objectUrl;
  });
}

function resolveCanvasMimeType(
  canvas: HTMLCanvasElement,
  preferred: "image/webp" | "image/jpeg"
): "image/webp" | "image/jpeg" {
  if (preferred === "image/webp") {
    const probe = canvas.toDataURL("image/webp", 0.8);
    if (probe.startsWith("data:image/webp")) {
      return "image/webp";
    }
  }
  return "image/jpeg";
}

function findBestQualityForCanvas(
  canvas: HTMLCanvasElement,
  mimeType: "image/webp" | "image/jpeg",
  maxBytes: number
): { dataUrl: string; byteLength: number } | null {
  const minCandidate = canvas.toDataURL(mimeType, 0.25);
  const minBytes = estimateBase64ByteLength(minCandidate);
  if (minBytes > maxBytes) {
    return null;
  }

  let low = 0.25;
  let high = 0.92;
  let bestDataUrl = minCandidate;
  let bestBytes = minBytes;

  for (let i = 0; i < 6; i += 1) {
    const mid = (low + high) / 2;
    const candidate = canvas.toDataURL(mimeType, mid);
    const bytes = estimateBase64ByteLength(candidate);
    if (bytes <= maxBytes) {
      bestDataUrl = candidate;
      bestBytes = bytes;
      low = mid;
    } else {
      high = mid;
    }
  }

  return { dataUrl: bestDataUrl, byteLength: bestBytes };
}

/**
 * Converts an uploaded image File into a base64 Data URL guaranteed to fit within maxBytes (default 100 KB).
 * Files already within maxBytes are returned as-is without re-encoding.
 */
export async function compressImageToBase64(
  file: File,
  options: ImageCompressOptions = {}
): Promise<CompressedImageResult> {
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const preferredMimeType = options.preferredMimeType ?? "image/webp";

  if (file.size <= maxBytes) {
    const dataUrl = await readFileAsDataUrl(file);
    const byteLength = estimateBase64ByteLength(dataUrl);
    if (byteLength > 0 && byteLength <= maxBytes) {
      return {
        dataUrl,
        byteLength,
        originalByteLength: file.size,
        wasCompressed: false,
      };
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const naturalWidth = img.naturalWidth || img.width;
    const naturalHeight = img.naturalHeight || img.height;

    if (naturalWidth <= 0 || naturalHeight <= 0) {
      throw new Error("Invalid image dimensions.");
    }

    const largestSide = Math.max(naturalWidth, naturalHeight);
    const initialRatio = largestSide > maxDimension ? maxDimension / largestSide : 1;
    const baseWidth = Math.max(1, Math.round(naturalWidth * initialRatio));
    const baseHeight = Math.max(1, Math.round(naturalHeight * initialRatio));

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context is unavailable.");
    }

    canvas.width = 1;
    canvas.height = 1;
    const outputMimeType = resolveCanvasMimeType(canvas, preferredMimeType);

    for (const factor of SCALE_FACTORS) {
      const targetWidth = Math.max(1, Math.round(baseWidth * factor));
      const targetHeight = Math.max(1, Math.round(baseHeight * factor));
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      ctx.clearRect(0, 0, targetWidth, targetHeight);
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      const best = findBestQualityForCanvas(canvas, outputMimeType, maxBytes);
      if (best) {
        return {
          dataUrl: best.dataUrl,
          byteLength: best.byteLength,
          originalByteLength: file.size,
          wasCompressed: true,
        };
      }
    }

    // Last-resort attempt at smallest scale with lowest quality
    const fallbackDataUrl = canvas.toDataURL("image/jpeg", 0.1);
    const fallbackBytes = estimateBase64ByteLength(fallbackDataUrl);
    if (fallbackBytes > 0 && fallbackBytes <= maxBytes) {
      return {
        dataUrl: fallbackDataUrl,
        byteLength: fallbackBytes,
        originalByteLength: file.size,
        wasCompressed: true,
      };
    }

    throw new Error("Unable to compress image under target size.");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
