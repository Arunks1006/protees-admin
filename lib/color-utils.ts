export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toByte = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`.toUpperCase();
}

export function formatRgb(hex: string): string {
  const rgb = hexToRgb(hex);
  return rgb ? `${rgb.r}, ${rgb.g}, ${rgb.b}` : "0, 0, 0";
}

/**
 * Parses `"r, g, b"`, `"r g b"`, `"rgb(r, g, b)"`, or `"#rrggbb"` / `"#rgb"` into `#RRGGBB`.
 */
export function parseColorInputToHex(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;

  if (raw.startsWith("#") || /^[0-9a-fA-F]{6}$/.test(raw)) {
    const rgb = hexToRgb(raw);
    return rgb ? rgbToHex(rgb.r, rgb.g, rgb.b) : null;
  }

  const rgbMatch = raw.match(/^(?:rgb\s*\(\s*)?(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*\)?$/i);
  if (!rgbMatch) return null;

  const r = Number(rgbMatch[1]);
  const g = Number(rgbMatch[2]);
  const b = Number(rgbMatch[3]);
  if ([r, g, b].some((n) => Number.isNaN(n) || n < 0 || n > 255)) return null;

  return rgbToHex(r, g, b);
}
