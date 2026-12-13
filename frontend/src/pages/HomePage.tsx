import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type {
  ClubDto,
  ClubRankingDto,
  EvolutionRankingDto,
  MemberDto,
  OverallRankingEntryDto,
  SeasonDto,
  SeasonRankingDto
} from '../api/types'
import { Avatar, PatenteBadge } from '../components/Badges'
import { ClubRankingTable, EvolutionTable, OverallRankingTable, SeasonRankingTable } from '../components/RankingTables'
import { StatCard } from '../components/StatCard'
import { ErrorState, LoadingState } from '../components/States'
import { formatPoints } from '../lib/format'

interface HomeData {
  seasons: SeasonDto[]
  members: MemberDto[]
  clubs: ClubDto[]
  overall: OverallRankingEntryDto[]
  latest: SeasonDto | null
  seasonRanking: SeasonRankingDto | null
  clubRanking: ClubRankingDto | null
  evolution: EvolutionRankingDto | null
}

export function HomePage() {
  const [data, setData] = useState<HomeData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    async function load() {
      try {
        const [seasons, members, clubs, overall] = await Promise.all([
          api.seasons.list(),
          api.members.list(),
          api.clubs.list(),
          api.rankings.overall()
        ])

        const latest = seasons.length > 0 ? seasons[seasons.length - 1] : null
        let seasonRanking: SeasonRankingDto | null = null
        let clubRanking: ClubRankingDto | null = null
        let evolution: EvolutionRankingDto | null = null

        if (latest) {
          ;[seasonRanking, clubRanking, evolution] = await Promise.all([
            api.rankings.season(latest.id),
            api.rankings.clubs(latest.id),
            api.rankings.evolution(latest.id)
          ])
        }

        if (active) {
          setData({ seasons, members, clubs, overall, latest, seasonRanking, clubRanking, evolution })
        }
      } catch (reason) {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'Não foi possível carregar a página.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [reloadKey])

  if (loading) {
    return (
      <div className="container page">
        <LoadingState label="Montando os rankings…" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="container page">
        <ErrorState
          message={error ?? 'Não foi possível carregar a página.'}
          onRetry={() => setReloadKey(key => key + 1)}
        />
      </div>
    )
  }

  const { seasons, members, clubs, overall, latest, seasonRanking, clubRanking, evolution } = data
  const top3 = seasonRanking?.ranking.slice(0, 3) ?? []
  const totalPoints = overall.reduce((sum, entry) => sum + entry.totalPoints, 0)
  const latestScored = latest?.scoredMembers ?? 0
  const latestAverage = latestScored > 0 && seasonRanking ? Math.round(seasonRanking.totalPoints / latestScored) : 0

  return (
    <div className="container page home-page">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Visão pública · somente leitura</span>
          <h1>{latest ? latest.name : 'Sua liga começa aqui'}</h1>
          <p>
            {latest
              ? `Acompanhe o ranking da temporada ${latest.number}, as patentes e a evolução de cada membro ao longo das temporadas.`
              : 'Cadastre clubes, membros e temporadas. Os rankings e as patentes são calculados automaticamente.'}
          </p>

          <div className="hero-actions">
            <Link className="btn btn-primary" to="/temporadas">
              Ver rankings
            </Link>
            <Link className="btn btn-ghost" to="/membros">
              Explorar membros
            </Link>
          </div>

          {latest && (
            <div className="hero-facts">
              <span>
                <strong>{latest.scoredMembers}</strong> membros pontuados
              </span>
              <span>
                <strong>{formatPoints(seasonRanking?.totalPoints ?? 0)}</strong> pontos na temporada
              </span>
              <span>
                <strong>{formatPoints(latestAverage)}</strong> média por membro
              </span>
            </div>
          )}
        </div>

        <div className="hero-panel">
          {top3.length > 0 ? (
            <>
              <div className="hero-panel-heading">
                <span className="eyebrow">Pódio</span>
                <span className="muted">{latest?.name}</span>
              </div>
              <div className="podium">
                {top3.map(entry => (
                  <Link
                    key={entry.memberId}
                    to={`/membros/${entry.memberId}`}
                    className={`podium-card podium-${entry.position}`}
                  >
                    <span className="podium-rank">{entry.position}º</span>
                    <Avatar name={entry.memberName} />
                    <strong>{entry.memberName}</strong>
                    <span className="podium-club">{entry.clubName}</span>
                    <span className="podium-points">
                      {formatPoints(entry.points)} <small>pts</small>
                    </span>
                    <PatenteBadge patente={entry.patente} small />
                  </Link>
                ))}
              </div>
            </>
          ) : (
            <div className="podium-empty">
              <span className="eyebrow">Ranking da temporada</span>
              <h3>{latest ? 'Aguardando lançamentos' : 'Nenhuma temporada ainda'}</h3>
              <p>
                {latest
                  ? 'A temporada existe, mas ainda não recebeu pontuações.'
                  : 'Crie a primeira temporada, cadastre os membros e lance as pontuações no painel administrativo.'}
              </p>
              <Link className="btn btn-primary btn-sm" to="/admin">
                Abrir painel admin
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="stat-grid" aria-label="Resumo geral">
        <StatCard label="Membros" value={formatPoints(members.length)} hint="cadastrados" icon={<i className="fa-solid fa-users" />} />
        <StatCard label="Clubes" value={formatPoints(clubs.length)} hint="na liga" icon={<i className="fa-solid fa-shield-halved" />} />
        <StatCard label="Temporadas" value={formatPoints(seasons.length)} hint="sequenciais" icon={<i className="fa-solid fa-calendar-days" />} />
        <StatCard
          label="Pontos acumulados"
          value={formatPoints(totalPoints)}
          hint="todas as temporadas"
          icon={<i className="fa-solid fa-bolt" />}
        />
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Temporada atual</span>
            <h2>Ranking geral</h2>
            <p className="section-subtitle">
              {latest ? `${latest.name} · ${formatPoints(seasonRanking?.totalPoints ?? 0)} pontos` : 'Nenhuma temporada criada'}
            </p>
          </div>
          <Link className="btn btn-ghost btn-sm" to="/temporadas">
            Ver temporadas
          </Link>
        </div>

        <div className="card">
          {latest ? (
            <SeasonRankingTable
              entries={seasonRanking?.ranking ?? []}
              limit={8}
              emptyDescription="Use o painel administrativo para lançar as pontuações desta temporada."
            />
          ) : (
            <div className="state-box state-empty">
              <span className="state-icon" aria-hidden="true"><i className="fa-solid fa-trophy" /></span>
              <h3>Nenhuma temporada cadastrada</h3>
              <p>Crie a primeira temporada para começar a registrar pontuações.</p>
              <Link className="btn btn-primary btn-sm" to="/admin">
                Ir para o painel
              </Link>
            </div>
          )}
        </div>
      </section>

      <div className="split-grid">
        <section className="card card-padded">
          <div className="card-heading">
            <div>
              <span className="eyebrow">Quem mais cresceu</span>
              <h2>Maior evolução</h2>
              <p className="section-subtitle">
                {evolution?.previousSeason
                  ? `Comparado a ${evolution.previousSeason.name}`
                  : 'Sem temporada anterior para comparar'}
              </p>
            </div>
            <Link className="text-link" to="/temporadas">
              Detalhes <i className="fa-solid fa-arrow-right" aria-hidden="true" />
            </Link>
          </div>

          <EvolutionTable
            entries={evolution?.ranking ?? []}
            limit={5}
            emptyDescription={
              evolution?.previousSeason
                ? 'Nenhum membro possui pontuação nas duas temporadas comparadas.'
                : 'A evolução aparece a partir da segunda temporada.'
            }
          />
        </section>

        <section className="card card-padded">
          <div className="card-heading">
            <div>
              <span className="eyebrow">Disputa por equipes</span>
              <h2>Ranking de clubes</h2>
              <p className="section-subtitle">
                {latest ? `Pontuação de ${latest.name}` : 'Acumulado'}
              </p>
            </div>
            <Link className="text-link" to="/clubes">
              Ver clubes <i className="fa-solid fa-arrow-right" aria-hidden="true" />
            </Link>
          </div>

          <ClubRankingTable entries={(clubRanking?.ranking ?? []).slice(0, 6)} />
        </section>
      </div>

      <section className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Todas as temporadas</span>
            <h2>Ranking acumulado</h2>
            <p className="section-subtitle">Soma de todas as pontuações registradas por membro.</p>
          </div>
          <Link className="btn btn-ghost btn-sm" to="/membros">
            Ver todos os membros
          </Link>
        </div>

        <div className="card">
          <OverallRankingTable entries={overall} limit={5} />
        </div>
      </section>
    </div>
  )
}
