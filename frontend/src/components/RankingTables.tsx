import { Link } from 'react-router-dom'
import type {
  ClubRankingEntryDto,
  EvolutionEntryDto,
  OverallRankingEntryDto,
  SeasonRankingEntryDto,
  TierCountDto
} from '../api/types'
import { formatPoints, formatSignedPercent } from '../lib/format'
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
              <td className="cell-rank" data-label="">
                <PositionBadge position={entry.position} />
              </td>
              <td className="cell-primary" data-label="">
                <div className="member-cell">
                  <Avatar clubName={entry.clubName} color={entry.clubColor} />
                  <Link className="table-link" to={`/membros/${entry.memberId}`}>
                    {entry.memberName}
                  </Link>
                </div>
              </td>
              <td className="muted" data-label="Clube">{entry.clubName}</td>
              <td className="num strong" data-label="Pontos">{formatPoints(entry.points)}</td>
              <td data-label="Patente">
                <PatenteBadge patente={entry.patente} small />
              </td>
              <td className="num" data-label="Variação">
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
          {rows.map(entry => {
            const previousPoints = Number.isFinite(entry.previousPoints) ? entry.previousPoints : 0
            const currentPoints = Number.isFinite(entry.points) ? entry.points : 0
            const percent =
              previousPoints > 0 ? ((currentPoints - previousPoints) / previousPoints) * 100 : null
            const percentLabel = percent === null ? '' : formatSignedPercent(percent)

            return (
              <tr key={entry.memberId}>
                <td className="cell-rank" data-label="">
                  <PositionBadge position={entry.position} />
                </td>
                <td className="cell-primary" data-label="">
                  <div className="member-cell">
                    <Avatar clubName={entry.clubName} color={entry.clubColor} />
                    <Link className="table-link" to={`/membros/${entry.memberId}`}>
                      {entry.memberName}
                    </Link>
                  </div>
                </td>
                <td className="muted" data-label="Clube">{entry.clubName}</td>
                <td className="num muted" data-label="Anterior">{formatPoints(previousPoints)}</td>
                <td className="num strong" data-label="Atual">{formatPoints(currentPoints)}</td>
                <td className="num" data-label="Evolução">
                  <DeltaBadge delta={entry.deltaPoints} tierChange={entry.tierChange} />
                  <span className="delta-caption">
                    {entry.pointsTrend}
                    {percentLabel ? ` · ${percentLabel}` : ''}
                  </span>
                </td>
                <td data-label="Patente">
                  <PatenteBadge patente={entry.patente} small />
                  <span className="delta-caption">
                    {entry.tierChange ? `Patente ${entry.tierChange.toLowerCase()}` : 'Sem patente anterior'}
                  </span>
                </td>
              </tr>
            )
          })}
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
              <td className="cell-rank" data-label="">
                <PositionBadge position={entry.position} />
              </td>
              <td className="cell-primary" data-label="">
                <div className="member-cell">
                  <Avatar clubName={entry.currentClubName} color={entry.currentClubColor} />
                  <Link className="table-link" to={`/membros/${entry.memberId}`}>
                    {entry.memberName}
                  </Link>
                </div>
              </td>
              <td className="muted" data-label="Clube atual">{entry.currentClubName ?? '—'}</td>
              <td className="num" data-label="Temporadas">{entry.seasonsPlayed}</td>
              <td className="num" data-label="Média">{formatPoints(Math.round(entry.averagePoints))}</td>
              <td className="num" data-label="Melhor" title={`${entry.bestSeasonName}: ${formatPoints(entry.bestSeasonPoints)} pontos`}>
                {formatPoints(entry.bestSeasonPoints)}
              </td>
              <td className="num strong" data-label="Total">{formatPoints(entry.totalPoints)}</td>
              <td data-label="Patente atual">
                <PatenteBadge patente={entry.currentPatente} small />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ClubRankingTable({
  entries,
  accumulated = false
}: {
  entries: ClubRankingEntryDto[]
  /** No acumulado a contagem representa participações somadas, não membros únicos. */
  accumulated?: boolean
}) {
  if (entries.length === 0) {
    return <EmptyState title="Nenhum clube cadastrado" description="Cadastre clubes no painel administrativo." />
  }

  const top = Math.max(...entries.map(entry => getClubRankingStats(entry).totalPoints), 1)
  const countLabel = accumulated ? 'Participações' : 'Membros pontuados'

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Clube</th>
            <th scope="col" className="num">
              {countLabel}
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
                <td className="cell-rank" data-label="">
                  <PositionBadge position={entry.position} />
                </td>
                <td className="cell-primary" data-label="">
                  <strong>{entry.clubName}</strong>
                  <div className="bar-track" aria-hidden="true">
                    <span
                      className="bar-fill"
                      style={{ width: `${Math.max(2, (stats.totalPoints / top) * 100)}%` }}
                    />
                  </div>
                </td>
                <td className="num" data-label={countLabel}>{stats.participations}</td>
                <td className="num strong" data-label="Pontos">{formatPoints(stats.totalPoints)}</td>
                <td className="num" data-label="Média">{formatPoints(stats.averagePoints)}</td>
                <td data-label="Patente">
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
