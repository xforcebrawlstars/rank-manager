import { Link } from 'react-router-dom'
import type {
  ClubRankingEntryDto,
  EvolutionEntryDto,
  OverallRankingEntryDto,
  SeasonRankingEntryDto,
  TierCountDto
} from '../api/types'
import { formatPoints } from '../lib/format'
import { getClubRankingStats } from '../lib/clubRanking'
import { Avatar, DeltaBadge, PatenteBadge, PositionBadge } from './Badges'
import { EmptyState } from './States'

export function SeasonRankingTable({
  entries,
  limit,
  emptyTitle = 'Nenhuma pontuação lançada',
  emptyDescription = 'Assim que houver lançamentos, o ranking aparece aqui.'
}: {
  entries: SeasonRankingEntryDto[]
  limit?: number
  emptyTitle?: string
  emptyDescription?: string
}) {
  if (entries.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />
  }

  const rows = typeof limit === 'number' ? entries.slice(0, limit) : entries

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Membro</th>
            <th scope="col">Clube</th>
            <th scope="col" className="num">
              Pontos
            </th>
            <th scope="col">Patente</th>
            <th scope="col" className="num">
              Variação
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(entry => (
            <tr key={entry.memberId}>
              <td>
                <PositionBadge position={entry.position} />
              </td>
              <td>
                <div className="member-cell">
                  <Avatar name={entry.memberName} />
                  <Link className="table-link" to={`/membros/${entry.memberId}`}>
                    {entry.memberName}
                  </Link>
                </div>
              </td>
              <td className="muted">{entry.clubName}</td>
              <td className="num strong">{formatPoints(entry.points)}</td>
              <td>
                <PatenteBadge patente={entry.patente} small />
              </td>
              <td className="num">
                <DeltaBadge delta={entry.deltaPoints} tierChange={entry.tierChange} />
                <span className="delta-caption">
                  {entry.deltaPoints === null ? 'Estreia' : entry.pointsTrend}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function EvolutionTable({
  entries,
  limit,
  emptyDescription = 'É necessário ter pontuação em duas temporadas para calcular a evolução.'
}: {
  entries: EvolutionEntryDto[]
  limit?: number
  emptyDescription?: string
}) {
  if (entries.length === 0) {
    return <EmptyState title="Sem base de comparação" description={emptyDescription} />
  }

  const rows = typeof limit === 'number' ? entries.slice(0, limit) : entries

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Membro</th>
            <th scope="col">Clube</th>
            <th scope="col" className="num">
              Anterior
            </th>
            <th scope="col" className="num">
              Atual
            </th>
            <th scope="col" className="num">
              Evolução
            </th>
            <th scope="col">Patente</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(entry => (
            <tr key={entry.memberId}>
              <td>
                <PositionBadge position={entry.position} />
              </td>
              <td>
                <div className="member-cell">
                  <Avatar name={entry.memberName} />
                  <Link className="table-link" to={`/membros/${entry.memberId}`}>
                    {entry.memberName}
                  </Link>
                </div>
              </td>
              <td className="muted">{entry.clubName}</td>
              <td className="num muted">{formatPoints(entry.previousPoints)}</td>
              <td className="num strong">{formatPoints(entry.points)}</td>
              <td className="num">
                <DeltaBadge delta={entry.deltaPoints} tierChange={entry.tierChange} />
                <span className="delta-caption">{entry.pointsTrend}</span>
              </td>
              <td>
                <PatenteBadge patente={entry.patente} small />
                <span className="delta-caption">Patente {entry.tierChange.toLowerCase()}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function OverallRankingTable({
  entries,
  limit
}: {
  entries: OverallRankingEntryDto[]
  limit?: number
}) {
  if (entries.length === 0) {
    return <EmptyState title="Ranking acumulado vazio" description="Lance a primeira temporada para começar." />
  }

  const rows = typeof limit === 'number' ? entries.slice(0, limit) : entries

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Membro</th>
            <th scope="col">Clube atual</th>
            <th scope="col" className="num">
              Temporadas
            </th>
            <th scope="col" className="num">
              Média
            </th>
            <th scope="col" className="num">
              Melhor
            </th>
            <th scope="col" className="num">
              Total
            </th>
            <th scope="col">Patente atual</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(entry => (
            <tr key={entry.memberId}>
              <td>
                <PositionBadge position={entry.position} />
              </td>
              <td>
                <div className="member-cell">
                  <Avatar name={entry.memberName} />
                  <Link className="table-link" to={`/membros/${entry.memberId}`}>
                    {entry.memberName}
                  </Link>
                </div>
              </td>
              <td className="muted">{entry.currentClubName ?? '—'}</td>
              <td className="num">{entry.seasonsPlayed}</td>
              <td className="num">{formatPoints(Math.round(entry.averagePoints))}</td>
              <td className="num" title={`${entry.bestSeasonName}: ${formatPoints(entry.bestSeasonPoints)} pontos`}>
                {formatPoints(entry.bestSeasonPoints)}
              </td>
              <td className="num strong">{formatPoints(entry.totalPoints)}</td>
              <td>
                <PatenteBadge patente={entry.currentPatente} small />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ClubRankingTable({ entries }: { entries: ClubRankingEntryDto[] }) {
  if (entries.length === 0) {
    return <EmptyState title="Nenhum clube cadastrado" description="Cadastre clubes no painel administrativo." />
  }

  const top = Math.max(...entries.map(entry => getClubRankingStats(entry).totalPoints), 1)

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Clube</th>
            <th scope="col" className="num">
              Membros pontuados
            </th>
            <th scope="col" className="num">
              Pontos
            </th>
            <th scope="col" className="num">
              Média
            </th>
            <th scope="col">Patente</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(entry => {
            const stats = getClubRankingStats(entry)

            return (
              <tr key={entry.clubId}>
                <td>
                  <PositionBadge position={entry.position} />
                </td>
                <td>
                  <strong>{entry.clubName}</strong>
                  <div className="bar-track" aria-hidden="true">
                    <span
                      className="bar-fill"
                      style={{ width: `${Math.max(2, (stats.totalPoints / top) * 100)}%` }}
                    />
                  </div>
                </td>
                <td className="num">{stats.members}</td>
                <td className="num strong">{formatPoints(stats.totalPoints)}</td>
                <td className="num">{formatPoints(stats.averagePoints)}</td>
                <td>
                  <PatenteBadge patente={stats.rankName} small />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function TierGrid({ tiers }: { tiers: TierCountDto[] }) {
  const visible = tiers.filter(tier => tier.count > 0)

  if (visible.length === 0) {
    return (
      <EmptyState
        title="Sem patentes nesta temporada"
        description="Lance pontuações para visualizar a distribuição de patentes."
      />
    )
  }

  const max = Math.max(...visible.map(tier => tier.count))

  return (
    <div className="tier-grid">
      {visible.map(tier => (
        <div className="tier-card" key={tier.patente}>
          <div className="tier-card-top">
            <PatenteBadge patente={tier.patente} small />
            <strong>{tier.count}</strong>
          </div>
          <div className="bar-track" aria-hidden="true">
            <span className="bar-fill" style={{ width: `${Math.max(4, (tier.count / max) * 100)}%` }} />
          </div>
          <span className="tier-card-hint">
            {tier.count === 1 ? '1 membro' : `${tier.count} membros`}
          </span>
        </div>
      ))}
    </div>
  )
}
