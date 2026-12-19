import type { CSSProperties } from 'react'
import { formatSigned } from '../lib/format'
import { getAvatarPalette } from '../lib/clubColor'
import { tierClass } from '../lib/patente'

export function PatenteBadge({
  patente,
  small = false
}: {
  patente: string | null | undefined
  small?: boolean
}) {
  if (!patente) return <span className="muted">Sem patente</span>

  return (
    <span className={`tier-badge ${tierClass(patente)}${small ? ' tier-badge-sm' : ''}`}>
      {patente}
    </span>
  )
}

export function DeltaBadge({
  delta,
  tierChange
}: {
  delta: number | null | undefined
  tierChange?: string | null
}) {
  if (delta === null || delta === undefined) return <span className="muted">—</span>

  const tone = delta > 0 ? 'delta-up' : delta < 0 ? 'delta-down' : 'delta-flat'
  const trendIcon = delta > 0 ? 'fa-arrow-trend-up' : delta < 0 ? 'fa-arrow-trend-down' : 'fa-minus'
  const title = tierChange ? `Patente: ${tierChange.toLowerCase()}` : undefined

  return (
    <span className={`delta ${tone}`} title={title}>
      <i className={`fa-solid ${trendIcon}`} aria-hidden="true" />
      {formatSigned(delta)}
    </span>
  )
}

export function PositionBadge({ position }: { position: number }) {
  if (position <= 3) {
    return (
      <span className={`position pos-${position}`} title={`${position}º lugar`}>
        <i className={`fa-solid ${position === 1 ? 'fa-trophy' : 'fa-medal'}`} aria-hidden="true" />
        <span className="sr-only">{position}º lugar</span>
      </span>
    )
  }

  return <span className="position">{position}</span>
}

export function Avatar({
  clubName,
  color
}: {
  clubName?: string | null
  color?: string | null
}) {
  const palette = getAvatarPalette(color)
  const style = palette
    ? ({
        '--avatar-bg': palette.background,
        '--avatar-border': palette.border,
        '--avatar-glow': palette.glow
      } as CSSProperties)
    : undefined
  const label = clubName?.trim() || 'Sem clube'

  return (
    <span
      className={`avatar${palette ? ' avatar-club' : ''}`}
      style={style}
      title={label}
      role="img"
      aria-label={`Clube: ${label}`}
    />
  )
}
