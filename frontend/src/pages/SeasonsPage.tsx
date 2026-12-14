import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import type {
  ClubRankingDto,
  EvolutionRankingDto,
  SeasonRankingDto,
  SeasonDto,
  TierDistributionDto
} from '../api/types'
import { PageHeader } from '../components/PageHeader'
import { PatenteBadge } from '../components/Badges'
import { CopyRankingButton } from '../components/CopyRankingButton'
import { ClubRankingTable, EvolutionTable, SeasonRankingTable, TierGrid } from '../components/RankingTables'
import { SeasonPicker } from '../components/SeasonPicker'
import { StatCard } from '../components/StatCard'
import { EmptyState, ErrorState, LoadingState } from '../components/States'
import { useApi } from '../hooks/useApi'
import { formatPoints } from '../lib/format'
import { getSeasonRankingStats } from '../lib/seasonRanking'

interface SeasonDetail {
  ranking: SeasonRankingDto
  clubs: ClubRankingDto
  evolution: EvolutionRankingDto
  tiers: TierDistributionDto
}

export function SeasonsPage() {
  const seasonsState = useApi(() => api.seasons.list(), [])
  const [searchParams, setSearchParams] = useSearchParams()

  const seasons: SeasonDto[] = seasonsState.data ?? []
  const requestedId = searchParams.get('temporada')
  const selectedId =
    seasons.length === 0
      ? null
      : requestedId && seasons.some(season => season.id === requestedId)
        ? requestedId
        : seasons[seasons.length - 1].id

  const detailState = useApi<SeasonDetail | null>(async () => {
    if (!selectedId) return null

    const [ranking, clubs, evolution, tiers] = await Promise.all([
      api.rankings.season(selectedId),
      api.rankings.clubs(selectedId),
      api.rankings.evolution(selectedId),
      api.rankings.tiers(selectedId)
    ])

    return { ranking, clubs, evolution, tiers }
  }, [selectedId])

  const detail = detailState.data
  const summary = getSeasonRankingStats(detail?.ranking)

  function selectSeason(seasonId: string | null) {
    if (!seasonId) {
      setSearchParams({}, { replace: true })
      return
    }

    setSearchParams({ temporada: seasonId }, { replace: true })
  }

  return (
    <div className="container page">
      <PageHeader
        eyebrow="Histórico da liga"
        title="Temporadas"
        description="Ranking geral, evolução, clubes e distribuição de patentes de cada temporada."
        actions={
          <Link className="btn btn-ghost btn-sm" to="/admin">
            Gerenciar temporadas
          </Link>
        }
      />

      {seasonsState.loading && <LoadingState label="Carregando temporadas…" />}

      {seasonsState.error && (
        <ErrorState message={seasonsState.error} onRetry={seasonsState.reload} />
      )}

      {!seasonsState.loading && !seasonsState.error && seasons.length === 0 && (
        <EmptyState
          title="Nenhuma temporada cadastrada"
          description="Crie a primeira temporada no painel administrativo. A numeração é automática: 1, 2, 3…"
        >
          <Link className="btn btn-primary btn-sm" to="/admin">
            Criar temporada
          </Link>
        </EmptyState>
      )}

      {seasons.length > 0 && (
        <>
          <SeasonPicker seasons={seasons} value={selectedId} onChange={selectSeason} />

          {detailState.loading && <LoadingState label="Calculando rankings…" />}
          {detailState.error && <ErrorState message={detailState.error} onRetry={detailState.reload} />}

          {detail && (
            <>
              <section className="season-banner">
                <div>
                  <span className="eyebrow">Temporada {detail.ranking.season.number}</span>
                  <h2>{detail.ranking.season.name}</h2>
                  <p className="section-subtitle">
                    {summary.totalMembers > 0
                      ? `${summary.totalMembers} membros pontuados · ${formatPoints(summary.totalPoints)} pontos distribuídos`
                      : 'Temporada aberta, ainda sem pontuações.'}
                  </p>
                </div>
                <div className="season-banner-stats">
                  <StatCard
                    label="Pontos"
                    value={formatPoints(summary.totalPoints)}
                    hint="na temporada"
                  />
                  <StatCard
                    label="Membros"
                    value={formatPoints(summary.totalMembers)}
                    hint="pontuados"
                  />
                  <StatCard
                    label="Média geral"
                    value={formatPoints(summary.averagePoints)}
                    hint="por membro"
                  />
                  <StatCard
                    label="Patente geral"
                    value={<PatenteBadge patente={summary.rankName} small />}
                    hint="pela média da temporada"
                  />
                </div>
              </section>

              <section className="section">
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">Classificação</span>
                    <h2>Ranking geral da temporada</h2>
                  </div>
                  <div className="ranking-actions">
                    <span className="muted">{detail.ranking.ranking.length} posições</span>
                    <CopyRankingButton entries={detail.ranking.ranking} />
                  </div>
                </div>
                <div className="card">
                  <SeasonRankingTable entries={detail.ranking.ranking} />
                </div>
              </section>

              <div className="split-grid">
                <section className="card card-padded">
                  <div className="card-heading">
                    <div>
                      <span className="eyebrow">Comparação</span>
                      <h2>Maior evolução</h2>
                      <p className="section-subtitle">
                        {detail.evolution.previousSeason
                          ? `Variação em relação a ${detail.evolution.previousSeason.name}`
                          : 'Não existe temporada anterior'}
                      </p>
                    </div>
                  </div>
                  <EvolutionTable entries={detail.evolution.ranking} />
                </section>

                <section className="card card-padded">
                  <div className="card-heading">
                    <div>
                      <span className="eyebrow">Equipes</span>
                      <h2>Ranking de clubes</h2>
                      <p className="section-subtitle">Pontos conquistados na temporada</p>
                    </div>
                  </div>
                  <ClubRankingTable entries={detail.clubs.ranking} />
                </section>
              </div>

              <section className="section">
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">Distribuição</span>
                    <h2>Patentes da temporada</h2>
                    <p className="section-subtitle">Cada membro aparece na patente da própria pontuação.</p>
                  </div>
                </div>
                <div className="card card-padded">
                  <TierGrid tiers={detail.tiers.tiers} />
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  )
}
