const numberFormatter = new Intl.NumberFormat('pt-BR')

export function formatPoints(value: number): string {
  return numberFormatter.format(value)
}

export function formatSigned(value: number): string {
  return `${value > 0 ? '+' : ''}${numberFormatter.format(value)}`
}

export function formatSignedPercent(value: number): string {
  if (!Number.isFinite(value)) return ''

  const rounded = Math.round(value * 10) / 10
  const sign = rounded > 0 ? '+' : rounded < 0 ? '-' : ''
  const formatted = Math.abs(rounded).toLocaleString('pt-BR', { maximumFractionDigits: 1 })

  return `${sign}${formatted}%`
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(new Date(iso))
}

export function initials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}
