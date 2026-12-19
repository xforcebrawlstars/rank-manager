import { Link, useParams } from 'react-router-dom'
import { api } from '../api/client'
import type { MemberHistoryEntryDto } from '../api/types'
import { Avatar, DeltaBadge, PatenteBadge } from '../components/Badges'
import { PageHeader } from '../components/PageHeader'
import { StatCard } from '../components/StatCard'
import { ErrorState, LoadingState } from '../components/States'
import { useApi } from '../hooks/useApi'
import { formatDate, formatPoints } from '../lib/format'

export function MemberDetailPage() {
  const { id } = useParams<{ id: string }>()
  const state = useApi(() => api.members.get(id ?? ''), [id])

  if (state.loading) {
    return (
      <div className="container page">
        <LoadingState label="Carregando perfil…" />
      </div>
    )
  }

  if (state.error || !state.data) {
    return (
      <div className="container page">
        <ErrorState
          message={state.error ?? 'Membro não encontrado.'}
          onRetry={state.reload}
        />
      </div>
    )
  }

  const { member, history } = state.data
  const ordered = [...history].sort((left, right) => left.seasonNumber - right.seasonNumber)
  const first = ordered[0]
  const last = ordered[ordered.length - 1]
  const best = ordered.reduce<MemberHistoryEntryDto | null>(
    (current, entry) => (!current || entry.points > current.points ? entry : current),
    null
  )
  const average =
    ordered.length > 0 ? Math.round(ordered.reduce((sum, entry) => sum + entry.points, 0) / ordered.length) : 0
  const totalDelta = first && last ? last.points - first.points : null
  const clubChangeCount = ordered.filter(
    (entry, index) => index > 0 && ordered[index - 1].clubId !== entry.clubId
  ).length
  const maxPoints = Math.max(...ordered.map(entry => entry.points), 1)

  return (
    <div className="container page">
      <PageHeader
        eyebrow={member.currentClubName}
        title={member.name}
        description={
          <>
            No clube desde {formatDate(member.createdAt)} · {member.seasonsPlayed}{' '}
            {member.seasonsPlayed === 1 ? 'temporada registrada' : 'temporadas registradas'}
          </>
        }
        actions={
          <Link className="btn btn-ghost btn-sm" to="/membros">
            <i className="fa-solid fa-arrow-left" aria-hidden="true" /> Voltar para membros
          </Link>
        }
      />

      <section className="profile-banner">
        <div className="profile-identity">
          <Avatar clubName={member.currentClubName} color={member.currentClubColor} />
          <div>
            <span className="eyebrow">Clube atual</span>
            <h2>{member.currentClubName}</h2>
            <p className="section-subtitle">Histórico preservado mesmo em trocas de clube.</p>
          </div>
        </div>
        <div className="profile-badge">
          <span className="eyebrow">Última patente</span>
          <PatenteBadge patente={member.lastPatente} />
        </div>
      </section>

      <section className="stat-grid" aria-label="Resumo do membro">
        <StatCard label="Pontos acumulados" value={formatPoints(member.totalPoints)} hint="todas as temporadas" icon={<i className="fa-solid fa-bolt" />} />
        <StatCard label="Melhor temporada" value={best ? formatPoints(best.points) : '—'} hint={best?.seasonName ?? 'sem registros'} icon={<i className="fa-solid fa-trophy" />} />
        <StatCard label="Média por temporada" value={formatPoints(average)} hint={`${ordered.length} temporadas`} icon={<i className="fa-solid fa-chart-column" />} />
        <StatCard
          label="Evolução total"
          value={<DeltaBadge delta={totalDelta} />}
          hint={first && last ? `${first.seasonName} – ${last.seasonName}` : 'sem base de comparação'}
          icon={<i className="fa-solid fa-arrow-trend-up" />}
        />
      </section>

      {ordered.length > 1 && (
        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Progressão</span>
              <h2>Evolução por temporada</h2>
              <p className="section-subtitle">
                {clubChangeCount > 0
                  ? `O membro trocou de clube ${clubChangeCount} ${clubChangeCount === 1 ? 'vez' : 'vezes'} durante o período.`
                  : 'Pontuação final registrada em cada temporada.'}
              </p>
            </div>
          </div>

          <div className="card card-padded">
            <div className="progress-chart" role="img" aria-label="Gráfico de pontos por temporada">
              {ordered.map(entry => (
                <div className="chart-col" key={entry.seasonId}>
                  <span className="chart-value">{formatPoints(entry.points)}</span>
                  <div className="chart-bar-area">
                    <div
                      className="chart-bar"
                      style={{ height: `${Math.max(4, (entry.points / maxPoints) * 100)}%` }}
                      title={`${entry.seasonName}: ${formatPoints(entry.points)} pontos`}
                    />
                  </div>
                  <span className="chart-label">T{entry.seasonNumber}</span>
                  <span className="chart-sub">{entry.clubName}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Histórico</span>
            <h2>Temporadas do membro</h2>
          </div>
        </div>

        <div className="card">
          {ordered.length === 0 ? (
            <div className="state-box state-empty">
              <span className="state-icon" aria-hidden="true"><i className="fa-solid fa-clipboard-list" /></span>
              <h3>Nenhuma pontuação registrada</h3>
              <p>Este membro ainda não participou de uma temporada pontuada.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Temporada</th>
                    <th scope="col">Clube</th>
                    <th scope="col" className="num">Pontos</th>
                    <th scope="col">Patente</th>
                    <th scope="col" className="num">Variação</th>
                    <th scope="col">Patente anterior</th>
                  </tr>
                </thead>
                <tbody>
                  {ordered.map((entry, index) => {
                    const changedClub = index > 0 && ordered[index - 1].clubId !== entry.clubId

                    return (
                      <tr key={entry.seasonId}>
                        <td className="cell-primary" data-label="">
                          <strong>{entry.seasonName}</strong>
                          <span className="table-sub">T{entry.seasonNumber}</span>
                        </td>
                        <td data-label="Clube">
                          <span className="muted">{entry.clubName}</span>
                          {changedClub && <span className="pill">troca de clube</span>}
                        </td>
                        <td className="num strong" data-label="Pontos">{formatPoints(entry.points)}</td>
                        <td data-label="Patente">
                          <PatenteBadge patente={entry.patente} small />
                        </td>
                        <td className="num" data-label="Variação">
                          <DeltaBadge delta={entry.deltaPoints} tierChange={entry.tierChange} />
                          <span className="delta-caption">
                            {entry.deltaPoints === null ? 'Primeira temporada' : entry.pointsTrend}
                          </span>
                        </td>
                        <td data-label="Patente anterior">
                          {entry.previousPatente ? (
                            <>
                              <PatenteBadge patente={entry.previousPatente} small />
                              <span className="delta-caption">Patente {entry.tierChange?.toLowerCase()}</span>
                            </>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
