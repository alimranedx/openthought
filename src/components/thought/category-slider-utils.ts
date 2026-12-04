import type { Locale } from "@/i18n";

/**
 * Builds a home route URL preserving non-default locale and optional category filter.
 */
export function buildHomeHref(params: { lang?: Locale; category?: string }): string {
  const query = new URLSearchParams();
  if (params.lang && params.lang !== "en") {
    query.set("lang", params.lang);
  }
  if (params.category) {
    query.set("category", params.category);
  }
  const qs = query.toString();
  return qs ? `/?${qs}` : "/";
}

/**
 * Wraps a horizontal scroll offset into [0, loopWidth) for seamless infinite looping.
 */
export function wrapScrollOffset(offset: number, loopWidth: number): number {
  if (!Number.isFinite(loopWidth) || loopWidth <= 0) {
    return 0;
  }
  const wrapped = ((offset % loopWidth) + loopWidth) % loopWidth;
  return wrapped >= loopWidth ? 0 : wrapped;
}

/**
 * Converts wheel deltas (pixel, line, or page mode) into a horizontal pixel delta.
 */
export function normalizeWheelDelta(
  deltaX: number,
  deltaY: number,
  deltaMode: number,
  pageWidth: number
): number {
  const dominant = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
  if (dominant === 0) {
    return 0;
  }
  if (deltaMode === 1) {
    return dominant * 24;
  }
  if (deltaMode === 2) {
    return dominant * (pageWidth > 0 ? pageWidth : 320);
  }
  return dominant;
}
