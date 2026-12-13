import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth/AuthContext'
import { Alert } from '../components/States'

export function AdminLogin() {
  const { login } = useAuth()
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      await login(username.trim(), password)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível entrar.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container page login-page">
      <div className="login-card">
        <span className="login-icon" aria-hidden="true">
          <i className="fa-solid fa-lock" />
        </span>
        <span className="eyebrow">Área restrita</span>
        <h1>Acesso administrativo</h1>
        <p className="page-description">
          Entre para cadastrar clubes, membros, temporadas e lançar pontuações. A visão pública continua
          somente leitura.
        </p>

        {error && <Alert kind="error">{error}</Alert>}

        <form className="stack-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Usuário</span>
            <input
              value={username}
              onChange={event => setUsername(event.target.value)}
              autoComplete="username"
              required
              placeholder="admin"
            />
          </label>

          <label className="field">
            <span>Senha</span>
            <input
              type="password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              placeholder="••••••••"
            />
          </label>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Entrando…' : 'Entrar no painel'}
          </button>
        </form>

        <p className="login-hint">
          Credenciais definidas em <code>Admin__Username</code> / <code>Admin__Password</code> no backend.
        </p>
      </div>
    </div>
  )
}
