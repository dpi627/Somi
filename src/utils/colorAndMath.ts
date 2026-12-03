/**
 * Clamps a numeric value to the unit interval `[0, 1]`, returning `0` for non-finite inputs.
 */
export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(1, value))
}

/**
 * Converts a 6-digit hex color string into an `rgba(r, g, b, alpha)` CSS string.
 */
export function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.replace('#', '')
  const r = Number.parseInt(cleaned.slice(0, 2), 16)
  const g = Number.parseInt(cleaned.slice(2, 4), 16)
  const b = Number.parseInt(cleaned.slice(4, 6), 16)
  const safeAlpha = clamp01(alpha)
  if ([r, g, b].some(Number.isNaN)) {
    return `rgba(201, 169, 126, ${safeAlpha})`
  }
  return `rgba(${r}, ${g}, ${b}, ${safeAlpha})`
}
