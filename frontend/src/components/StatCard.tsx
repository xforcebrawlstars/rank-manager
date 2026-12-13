import type { ReactNode } from 'react'

export function StatCard({
  label,
  value,
  hint,
  icon
}: {
  label: string
  value: ReactNode
  hint?: string
  icon?: ReactNode
}) {
  return (
    <div className="stat-card">
      {icon && <span className="stat-icon" aria-hidden="true">{icon}</span>}
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {hint && <span className="stat-hint">{hint}</span>}
    </div>
  )
}
