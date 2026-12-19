import { useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { PageHeader } from '../components/PageHeader'
import { AdminClubs } from './AdminClubs'
import { AdminLogin } from './AdminLogin'
import { AdminMembers } from './AdminMembers'
import { AdminScores } from './AdminScores'
import { AdminSeasons } from './AdminSeasons'
import { AdminSocialLinks } from './AdminSocialLinks'

const tabs = [
  { id: 'clubs', label: 'Clubes', icon: 'fa-solid fa-shield-halved' },
  { id: 'members', label: 'Membros', icon: 'fa-solid fa-users' },
  { id: 'seasons', label: 'Temporadas', icon: 'fa-solid fa-calendar-days' },
  { id: 'scores', label: 'Pontuações', icon: 'fa-solid fa-bolt' },
  { id: 'social', label: 'Redes Sociais', icon: 'fa-solid fa-share-nodes' }
] as const

type TabId = (typeof tabs)[number]['id']

export function AdminPage() {
  const { session, isAuthenticated, logout } = useAuth()
  const [tab, setTab] = useState<TabId>('clubs')

  if (!isAuthenticated || !session) {
    return <AdminLogin />
  }

  return (
    <div className="container page">
      <PageHeader
        eyebrow="Área restrita"
        title="Painel administrativo"
        description={
          <>
            Conectado como <strong>{session.username}</strong>. As alterações são publicadas imediatamente na
            visão pública.
          </>
        }
        actions={
          <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
            Sair
          </button>
        }
      />

      <div className="admin-note">
        <i className="fa-solid fa-lock" aria-hidden="true" />
        <p>
          Apenas este painel grava dados. A visão pública é sempre somente leitura. As credenciais e o segredo
          do token são configurados por variáveis de ambiente no backend.
        </p>
      </div>

      <nav className="tabs" aria-label="Seções do painel">
        {tabs.map(item => (
          <button
            key={item.id}
            type="button"
            className={`tab${tab === item.id ? ' active' : ''}`}
            onClick={() => setTab(item.id)}
            aria-current={tab === item.id ? 'page' : undefined}
          >
            <span aria-hidden="true"><i className={item.icon} /></span> {item.label}
          </button>
        ))}
      </nav>

      <div className="admin-content">
        {tab === 'clubs' && <AdminClubs token={session.token} />}
        {tab === 'members' && <AdminMembers token={session.token} />}
        {tab === 'seasons' && <AdminSeasons token={session.token} />}
        {tab === 'scores' && (
          <AdminScores token={session.token} onGoToSeasons={() => setTab('seasons')} />
        )}
        {tab === 'social' && <AdminSocialLinks token={session.token} />}
      </div>
    </div>
  )
}
