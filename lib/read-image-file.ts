import { apiUrl } from "./api";

const IMAGE_EXT_RE =
  /\.(apng|avif|bmp|cr2|cur|dng|gif|heic|heif|ico|jfif|jpe?g|nef|pjp|pjpeg|png|psd|raw|svg|tga|tif|tiff|webp|xbm)$/i;

const MAX_DIMENSION = 960;
const OPTIMIZE_THRESHOLD_BYTES = 200 * 1024;

export interface UploadedImageResult {
  dataUrl: string;
  name: string;
  format: string;
  sizeLabel: string;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isImageFile(file: File): boolean {
  return file.type.startsWith("image/") || IMAGE_EXT_RE.test(file.name);
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read image file."));
    };
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

function optimizeViaCanvas(dataUrl: string, mimeType: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const longest = Math.max(img.naturalWidth, img.naturalHeight);
      if (!longest) {
        resolve(dataUrl);
        return;
      }
      const scale = longest > MAX_DIMENSION ? MAX_DIMENSION / longest : 1;
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const outputMime = mimeType === "image/png" ? "image/png" : "image/webp";
      const optimized = canvas.toDataURL(outputMime, 0.82);
      resolve(optimized.length < dataUrl.length ? optimized : dataUrl);
    };
    // Exotic formats (e.g. HEIC/TIFF/RAW/PSD) may not decode in canvas; keep original data URL.
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function resolveFormatLabel(file: File): string {
  const ext = file.name.split(".").pop()?.trim();
  if (ext && ext.length <= 6) return ext.toUpperCase();
  const sub = file.type.split("/")[1]?.split("+")[0];
  return sub ? sub.toUpperCase() : "IMAGE";
}

export async function uploadProductImages(
  files: File[],
): Promise<UploadedImageResult[]> {
  if (files.length === 0) return [];
  for (const file of files) {
    if (!isImageFile(file)) {
      throw new Error(
        "Please choose an image file (PNG, JPG, WebP, AVIF, SVG, or GIF).",
      );
    }
  }

  const formData = new FormData();
  for (const file of files) {
    formData.append("images", file);
  }

  const res = await fetch("/api/proxy/uploads", {
    method: "POST",
    body: formData,
  });
  const payload = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    message?: string;
    error?: string | { message?: string };
    files?: Array<{ url: string; mime: string; size: number }>;
  };

  if (!res.ok || !payload.files) {
    const errMsg =
      (typeof payload.message === "string" && payload.message) ||
      (typeof payload.error === "string"
        ? payload.error
        : payload.error?.message) ||
      "Could not upload image files.";
    throw new Error(errMsg);
  }

  const apiOrigin = apiUrl.replace(/\/+$/, "");
  return payload.files.map((uploaded, idx) => {
    const sourceFile = files[idx];
    const absoluteUrl = uploaded.url.startsWith("http")
      ? uploaded.url
      : `${apiOrigin}${uploaded.url.startsWith("/") ? "" : "/"}${uploaded.url}`;
    return {
      dataUrl: absoluteUrl,
      name: sourceFile?.name || `image-${idx + 1}`,
      format: sourceFile ? resolveFormatLabel(sourceFile) : "IMAGE",
      sizeLabel: formatBytes(uploaded.size ?? sourceFile?.size ?? 0),
    };
  });
}

export async function readImageFile(file: File): Promise<UploadedImageResult> {
  if (!isImageFile(file)) {
    throw new Error(
      "Please choose an image file (PNG, JPG, WebP, AVIF, SVG, GIF, HEIC, BMP, TIFF, etc.).",
    );
  }

  let dataUrl = await readAsDataUrl(file);
  const canOptimize =
    file.size > OPTIMIZE_THRESHOLD_BYTES &&
    file.type !== "image/svg+xml" &&
    file.type !== "image/gif" &&
    !file.name.toLowerCase().endsWith(".svg") &&
    !file.name.toLowerCase().endsWith(".gif");

  if (canOptimize) {
    dataUrl = await optimizeViaCanvas(dataUrl, file.type);
  }

  return {
    dataUrl,
    name: file.name,
    format: resolveFormatLabel(file),
    sizeLabel: formatBytes(file.size),
  };
}

const NON_IMAGE_URL_EXT_RE =
  /\.(html?|php|aspx?|jsp|pdf|txt|csv|json|xml|zip|rar|7z|tar|gz|exe|msi|dmg|mp4|mov|avi|webm|mkv|mp3|wav|ogg|doc|docx|xls|xlsx|ppt|pptx|js|mjs|css|woff2?)$/i;

export async function verifyImageLink(rawUrl: string): Promise<string> {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error("Please paste an image URL.");
  }
  if (/\s/.test(trimmed)) {
    throw new Error("Image link cannot contain spaces.");
  }

  let candidate = trimmed;
  if (trimmed.startsWith("/storage/") || trimmed.startsWith("/uploads/")) {
    const apiOrigin = apiUrl.replace(/\/+$/, "");
    candidate = `${apiOrigin}${trimmed}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error("Invalid URL format. Enter a full link starting with https:// or http://.");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only http:// or https:// image links are allowed.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("Image link must not contain embedded credentials.");
  }
  const host = parsed.hostname.toLowerCase();
  if (!host || (!host.includes(".") && host !== "localhost")) {
    throw new Error("Please enter a valid domain name in the image URL.");
  }
  if (NON_IMAGE_URL_EXT_RE.test(parsed.pathname)) {
    throw new Error("This URL does not point to an image file. Paste a direct image link (PNG, JPG, WebP, etc.).");
  }

  const normalizedUrl = parsed.toString();

  await new Promise<void>((resolve, reject) => {
    const img = new window.Image();
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      img.src = "";
      reject(new Error("Image link took too long to load. Verify the link or upload the image directly."));
    }, 10000);

    img.referrerPolicy = "no-referrer";
    img.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (img.naturalWidth < 2 || img.naturalHeight < 2) {
        reject(new Error("The link did not return a valid product image."));
        return;
      }
      resolve();
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      reject(
        new Error(
          "Could not load an image from this URL. Make sure it is a direct, public image link (not a webpage).",
        ),
      );
    };
    img.src = normalizedUrl;
  });

  return normalizedUrl;
}
