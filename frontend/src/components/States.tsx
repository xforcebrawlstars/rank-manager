import type { ReactNode } from 'react'

export function LoadingState({ label = 'Carregando dados…' }: { label?: string }) {
  return (
    <div className="state-box">
      <span className="spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state-box state-error" role="alert">
      <span className="state-icon" aria-hidden="true">
        <i className="fa-solid fa-triangle-exclamation" />
      </span>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onRetry}>
          Tentar novamente
        </button>
      )}
    </div>
  )
}

export function EmptyState({
  title,
  description,
  children
}: {
  title: string
  description?: string
  children?: ReactNode
}) {
  return (
    <div className="state-box state-empty">
      <span className="state-icon" aria-hidden="true">
        <i className="fa-solid fa-inbox" />
      </span>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {children}
    </div>
  )
}

export function Alert({
  kind = 'error',
  children
}: {
  kind?: 'error' | 'success' | 'info'
  children: ReactNode
}) {
  return (
    <div className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  )
}
