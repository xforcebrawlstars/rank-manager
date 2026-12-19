export const DEFAULT_CLUB_COLOR = '#8b5cf6'

export interface ClubColorPreset {
  value: string
  label: string
}

export const CLUB_COLOR_PRESETS: ClubColorPreset[] = [
  { value: '#8b5cf6', label: 'Roxo X-Force' },
  { value: '#6366f1', label: 'Índigo' },
  { value: '#22d3ee', label: 'Ciano' },
  { value: '#34d399', label: 'Esmeralda' },
  { value: '#fbbf24', label: 'Âmbar' },
  { value: '#fb7185', label: 'Coral' },
  { value: '#ec4899', label: 'Rosa' },
  { value: '#e2e8f0', label: 'Claro' },
  { value: '#334155', label: 'Escuro' }
]

type Rgb = [number, number, number]

function parseHex(value: string | null | undefined): Rgb | null {
  if (!value) return null

  let hex = value.trim()
  if (!hex.startsWith('#')) hex = `#${hex}`

  if (/^#[0-9a-f]{3}$/i.test(hex)) {
    hex = `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
  }

  if (!/^#[0-9a-f]{6}$/i.test(hex)) return null

  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16)
  ]
}

function channelToHex(channel: number): string {
  return Math.max(0, Math.min(255, Math.round(channel)))
    .toString(16)
    .padStart(2, '0')
}

function toHex([red, green, blue]: Rgb): string {
  return `#${channelToHex(red)}${channelToHex(green)}${channelToHex(blue)}`
}

function mix(from: Rgb, to: Rgb, amount: number): Rgb {
  return [
    from[0] + (to[0] - from[0]) * amount,
    from[1] + (to[1] - from[1]) * amount,
    from[2] + (to[2] - from[2]) * amount
  ]
}

function relativeLuminance([red, green, blue]: Rgb): number {
  const linear = (channel: number) => {
    const normalized = channel / 255
    return normalized <= 0.03928
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4
  }

  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue)
}

function contrastRatio(first: Rgb, second: Rgb): number {
  const lighter = Math.max(relativeLuminance(first), relativeLuminance(second))
  const darker = Math.min(relativeLuminance(first), relativeLuminance(second))
  return (lighter + 0.05) / (darker + 0.05)
}

export function normalizeClubColor(value: string | null | undefined): string | null {
  const rgb = parseHex(value)
  return rgb ? toHex(rgb) : null
}

export function contrastForeground(value: string | null | undefined): string {
  const rgb = parseHex(value)
  if (!rgb) return '#ffffff'

  const dark: Rgb = [11, 16, 32]
  const light: Rgb = [255, 255, 255]

  return contrastRatio(rgb, dark) >= contrastRatio(rgb, light) ? '#0b1020' : '#ffffff'
}

export interface AvatarPalette {
  background: string
  border: string
  foreground: string
  glow: string
}

export function getAvatarPalette(color?: string | null): AvatarPalette | null {
  const rgb = parseHex(color)
  if (!rgb) return null

  const start = mix(rgb, [255, 255, 255], 0.16)
  const end = mix(rgb, [0, 0, 0], 0.22)
  const border = mix(rgb, [255, 255, 255], 0.42)
  const glow = toHex(rgb)

  return {
    background: `linear-gradient(140deg, ${toHex(start)}, ${toHex(end)})`,
    border: toHex(border),
    foreground: contrastForeground(toHex(rgb)),
    glow: `${glow}73`
  }
}
