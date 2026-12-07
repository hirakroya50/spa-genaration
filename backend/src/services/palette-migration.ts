function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

interface RGB {
  r: number
  g: number
  b: number
}

const NAMED: Record<string, RGB> = {
  black: { r: 0, g: 0, b: 0 },
  white: { r: 255, g: 255, b: 255 },
  navy: { r: 0, g: 0, b: 128 },
  green: { r: 34, g: 197, b: 94 },
  brown: { r: 107, g: 62, b: 38 },
  gray: { r: 128, g: 128, b: 128 },
  grey: { r: 128, g: 128, b: 128 },
  red: { r: 220, g: 38, b: 38 },
  pink: { r: 255, g: 105, b: 180 },
  lavender: { r: 230, g: 230, b: 250 },
}

function parseColor(input: string): RGB | null {
  const value = input.trim().toLowerCase()
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/)
  if (hex) {
    const full = hex[1].length === 3 ? hex[1].split('').map((part) => part + part).join('') : hex[1]
    return {
      r: Number.parseInt(full.slice(0, 2), 16),
      g: Number.parseInt(full.slice(2, 4), 16),
      b: Number.parseInt(full.slice(4, 6), 16),
    }
  }
  const rgb = value.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/)
  if (rgb) {
    return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]) }
  }
  return NAMED[value] ?? null
}

function luminance(color: RGB): number {
  const channel = (part: number) => {
    const srgb = part / 255
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b)
}

function defaultTertiaryForBase(base: string): string {
  const rgb = parseColor(base)
  if (!rgb) return '#2a241c'
  return luminance(rgb) > 0.55 ? '#2a241c' : '#f3eee6'
}

/** Maps legacy palette.primary (accent) + palette.background (base) to primary / secondary / tertiary. */
export function migrateLegacyPalette(config: unknown): unknown {
  if (!isRecord(config)) return config
  const palette = config.palette
  if (!isRecord(palette)) return config
  if (typeof palette.background !== 'string') return config

  const legacyAccent =
    typeof palette.primary === 'string' && palette.primary.trim()
      ? palette.primary.trim()
      : '#F15A24'
  const legacyBase = palette.background.trim()
  const tertiary =
    typeof palette.tertiary === 'string' && palette.tertiary.trim()
      ? palette.tertiary.trim()
      : defaultTertiaryForBase(legacyBase)

  return {
    ...config,
    palette: {
      primary: legacyBase,
      secondary: legacyAccent,
      tertiary,
    },
  }
}