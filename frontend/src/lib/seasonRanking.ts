import type { SeasonRankingDto } from '../api/types'
import { patenteFor } from './patente'

export interface SeasonRankingStats {
  totalMembers: number
  totalPoints: number
  averagePoints: number
  rankName: string
}

function finiteNumber(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

/**
 * Resumo da temporada com fallback defensivo: enquanto a API reinicia (ou caso
 * uma resposta antiga use outro nome de campo), calcula a média localmente para
 * nunca exibir NaN. A patente usa a mesma tabela de 22 faixas do backend.
 */
export function getSeasonRankingStats(
  ranking: SeasonRankingDto | null | undefined
): SeasonRankingStats {
  const totalPoints = finiteNumber(ranking?.totalPoints) ?? 0
  const totalMembers = finiteNumber(ranking?.totalMembers) ?? 0
  const apiAverage = finiteNumber(ranking?.averagePoints)
  const averagePoints =
    apiAverage ?? (totalMembers > 0 ? Math.round(totalPoints / totalMembers) : 0)
  const apiRank = ranking?.averageRankName?.trim() || ranking?.averagePatente?.trim()
  const rankName = apiRank || patenteFor(averagePoints)

  return { totalMembers, totalPoints, averagePoints, rankName }
}
