import { formatSigned, initials } from '../lib/format'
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
  const title = tierChange ? `Patente: ${tierChange.toLowerCase()}` : undefined

  return (
    <span className={`delta ${tone}`} title={title}>
      {formatSigned(delta)}
    </span>
  )
}

export function PositionBadge({ position }: { position: number }) {
  const medal = position <= 3 ? ` pos-${position}` : ''

  return <span className={`position${medal}`}>{position}</span>
}

export function Avatar({ name }: { name: string }) {
  return (
    <span className="avatar" aria-hidden="true">
      {initials(name)}
    </span>
  )
}
