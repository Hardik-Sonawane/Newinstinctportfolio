let ctx: CanvasRenderingContext2D | null = null;

/** Read a CSS custom property and return a full 6-digit hex (minifiers shorten #ccff00 to #cf0). */
export function themeHex(name: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  if (!ctx) ctx = document.createElement("canvas").getContext("2d");
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  if (!ctx) return fallback;
  ctx.fillStyle = "#000000";
  ctx.fillStyle = raw || fallback;
  const v = String(ctx.fillStyle);
  return /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;
}

export function rgbOf(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function isLightTheme(): boolean {
  return getComputedStyle(document.documentElement).getPropertyValue("--t-light-mode").trim() === "1";
}
