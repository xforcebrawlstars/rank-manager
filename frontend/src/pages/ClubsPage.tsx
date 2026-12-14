import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { ClubDto, ClubRankingDto, MemberDto, SeasonDto } from '../api/types'
import { Avatar, PatenteBadge } from '../components/Badges'
import { PageHeader } from '../components/PageHeader'
import { ClubRankingTable } from '../components/RankingTables'
import { SeasonPicker } from '../components/SeasonPicker'
import { StatCard } from '../components/StatCard'
import { ErrorState, LoadingState } from '../components/States'
import { useApi } from '../hooks/useApi'
import { getClubRankingSummary } from '../lib/clubRanking'
import { formatPoints } from '../lib/format'

interface DirectoryData {
  clubs: ClubDto[]
  members: MemberDto[]
}

export function ClubsPage() {
  const seasonsState = useApi(() => api.seasons.list(), [])
  const [selectedSeasonId, setSelectedSeasonId] = useState<string | null>(null)
  const rankingState = useApi(() => api.rankings.clubs(selectedSeasonId), [selectedSeasonId])
  const directoryState = useApi<DirectoryData>(async () => {
    const [clubs, members] = await Promise.all([api.clubs.list(), api.members.list()])
    return { clubs, members }
  }, [])

  const seasons: SeasonDto[] = seasonsState.data ?? []
  const directory = directoryState.data
  const ranking: ClubRankingDto | null = rankingState.data
  const loading = seasonsState.loading || directoryState.loading || rankingState.loading
  const error = seasonsState.error ?? directoryState.error ?? rankingState.error

  function reloadAll() {
    seasonsState.reload()
    directoryState.reload()
    rankingState.reload()
  }

  if (loading) {
    return (
      <div className="container page">
        <LoadingState label="Carregando clubes…" />
      </div>
    )
  }

  if (error || !directory) {
    return (
      <div className="container page">
        <ErrorState message={error ?? 'Não foi possível carregar os clubes.'} onRetry={reloadAll} />
      </div>
    )
  }

  const { clubs, members } = directory
  const selectedSeason = seasons.find(season => season.id === selectedSeasonId) ?? null
  const totals = ranking?.totalPoints ?? clubs.reduce((sum, club) => sum + club.totalPoints, 0)
  const leader = ranking?.ranking[0] ?? null
  const rankingEntries = ranking?.ranking ?? []
  const overall = getClubRankingSummary(ranking, rankingEntries)

  return (
    <div className="container page">
      <PageHeader
        eyebrow="Equipes"
        title="Clubes"
        description="Ranking histórico por clube e elenco atual de cada equipe."
        actions={
          <Link className="btn btn-ghost btn-sm" to="/admin">
            Gerenciar clubes
          </Link>
        }
      />

      <section className="stat-grid" aria-label="Resumo de clubes">
        <StatCard label="Clubes" value={formatPoints(clubs.length)} hint="cadastrados" icon={<i className="fa-solid fa-shield-halved" />} />
        <StatCard label="Membros" value={formatPoints(members.length)} hint="na liga" icon={<i className="fa-solid fa-users" />} />
        <StatCard
          label="Pontos"
          value={formatPoints(totals)}
          hint={selectedSeason ? selectedSeason.name : 'todas as temporadas'}
          icon={<i className="fa-solid fa-bolt" />}
        />
        <StatCard
          label="Líder"
          value={leader?.clubName ?? '—'}
          hint={leader ? `${formatPoints(leader.totalPoints)} pontos` : 'sem pontuações'}
          icon={<i className="fa-solid fa-trophy" />}
        />
      </section>

      <div className="section-heading">
        <div>
          <span className="eyebrow">Ranking</span>
          <h2>Pontuação dos clubes</h2>
          <p className="section-subtitle">
            {selectedSeason
              ? `Somente a ${selectedSeason.name}. O clube considerado é o registrado no lançamento.`
              : 'Soma de todas as temporadas. O clube considerado é o registrado em cada lançamento.'}
          </p>
        </div>
      </div>

      <SeasonPicker
        seasons={seasons}
        value={selectedSeasonId}
        onChange={setSelectedSeasonId}
        includeAll
      />

      <div className="ranking-summary" aria-label="Resumo geral da pontuação dos clubes">
        <div className="ranking-summary-item">
          <span className="ranking-summary-icon" aria-hidden="true">
            <i className="fa-solid fa-chart-simple" />
          </span>
          <div>
            <span className="eyebrow">Média geral</span>
            <strong>
              {formatPoints(overall.averagePoints)} <small>pts/membro</small>
            </strong>
          </div>
        </div>

        <div className="ranking-summary-item">
          <span className="ranking-summary-icon" aria-hidden="true">
            <i className="fa-solid fa-medal" />
          </span>
          <div>
            <span className="eyebrow">Patente geral</span>
            <PatenteBadge patente={overall.rankName} />
          </div>
        </div>

        <div className="ranking-summary-item">
          <span className="ranking-summary-icon" aria-hidden="true">
            <i className="fa-solid fa-users" />
          </span>
          <div>
            <span className="eyebrow">Membros pontuados</span>
            <strong>
              {formatPoints(overall.members)} <small>soma por clube</small>
            </strong>
          </div>
        </div>
      </div>

      <div className="card">
        <ClubRankingTable entries={rankingEntries} />
      </div>

      <section className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Elenco atual</span>
            <h2>Clubes e membros</h2>
            <p className="section-subtitle">
              Membros aparecem no clube em que estão hoje; o ranking acima preserva o clube de cada temporada.
            </p>
          </div>
        </div>

        {clubs.length === 0 ? (
          <div className="state-box state-empty">
            <span className="state-icon" aria-hidden="true"><i className="fa-solid fa-shield-halved" /></span>
            <h3>Nenhum clube cadastrado</h3>
            <p>Cadastre o primeiro clube no painel administrativo.</p>
            <Link className="btn btn-primary btn-sm" to="/admin">
              Cadastrar clube
            </Link>
          </div>
        ) : (
          <div className="club-grid">
            {clubs.map(club => {
              const clubMembers = members
                .filter(member => member.currentClubId === club.id)
                .sort((left, right) => right.totalPoints - left.totalPoints)

              return (
                <article className="card club-card" key={club.id}>
                  <div className="club-card-head">
                    <div>
                      <span className="eyebrow">Clube</span>
                      <h3>{club.name}</h3>
                    </div>
                    <span className="badge-soft">
                      {club.memberCount} {club.memberCount === 1 ? 'membro' : 'membros'}
                    </span>
                  </div>

                  <p className="club-card-total">
                    <strong>{formatPoints(club.totalPoints)}</strong> pts acumulados
                  </p>

                  <div className="club-member-list">
                    {clubMembers.length === 0 && <p className="muted">Nenhum membro vinculado atualmente.</p>}

                    {clubMembers.map(member => (
                      <Link key={member.id} to={`/membros/${member.id}`} className="club-member">
                        <Avatar name={member.name} />
                        <span className="club-member-name">{member.name}</span>
                        <span className="club-member-meta">
                          {formatPoints(member.totalPoints)} pts
                        </span>
                        <PatenteBadge patente={member.lastPatente} small />
                      </Link>
                    ))}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
