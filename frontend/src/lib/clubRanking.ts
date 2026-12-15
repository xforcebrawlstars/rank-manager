import type { ClubRankingDto, ClubRankingEntryDto } from '../api/types'
import { patenteFor } from './patente'

export interface ClubRankingStats {
  totalPoints: number
  /** Participações pontuadas usadas como divisor da média. */
  participations: number
  averagePoints: number
  rankName: string
}

function finiteNumber(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function getClubRankingStats(entry: ClubRankingEntryDto): ClubRankingStats {
  const totalPoints = finiteNumber(entry.totalPoints) ?? 0
  const participations =
    finiteNumber(entry.scoredParticipations) ??
    finiteNumber(entry.scoredMembersCount) ??
    finiteNumber(entry.scoredMembers) ??
    0
  const apiAverage = finiteNumber(entry.averagePoints)
  const averagePoints = apiAverage ?? (participations > 0 ? Math.round(totalPoints / participations) : 0)
  const apiRank = entry.rankName?.trim() || entry.patente?.trim()
  const rankName = apiRank || patenteFor(averagePoints)

  return { totalPoints, participations, averagePoints, rankName }
}

export function getClubRankingSummary(
  ranking: ClubRankingDto | null,
  entries: ClubRankingEntryDto[]
): ClubRankingStats {
  const stats = entries.map(getClubRankingStats)
  const participations = stats.reduce((sum, entry) => sum + entry.participations, 0)
  const totalPoints = finiteNumber(ranking?.totalPoints) ?? stats.reduce((sum, entry) => sum + entry.totalPoints, 0)
  const apiAverage = finiteNumber(ranking?.averagePoints)
  const averagePoints =
    apiAverage ?? (participations > 0 ? Math.round(totalPoints / participations) : 0)
  const apiRank = ranking?.averageRankName?.trim() || ranking?.averagePatente?.trim()
  const rankName = apiRank || patenteFor(averagePoints)

  return { totalPoints, participations, averagePoints, rankName }
}
