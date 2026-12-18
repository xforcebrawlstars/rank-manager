import { useEffect, useMemo, useState } from 'react'
import { api } from '../api/client'
import type { EvolutionRankingDto, SeasonDto } from '../api/types'
import { EvolutionTable } from './RankingTables'
import { ErrorState, LoadingState } from './States'

function findPreviousSeason(seasons: SeasonDto[], target: SeasonDto): SeasonDto | null {
  let candidate: SeasonDto | null = null

  for (const season of seasons) {
    if (season.number < target.number && (!candidate || season.number > candidate.number)) {
      candidate = season
    }
  }

  return candidate
}

function findNextSeason(seasons: SeasonDto[], target: SeasonDto): SeasonDto | null {
  let candidate: SeasonDto | null = null

  for (const season of seasons) {
    if (season.number > target.number && (!candidate || season.number < candidate.number)) {
      candidate = season
    }
  }

  return candidate
}

export function EvolutionComparison({
  seasons,
  defaultComparedSeasonId,
  limit,
  singleSeasonDescription = 'A evolução aparece a partir da segunda temporada.'
}: {
  seasons: SeasonDto[]
  defaultComparedSeasonId?: string | null
  limit?: number
  singleSeasonDescription?: string
}) {
  const sortedSeasons = useMemo(
    () => [...seasons].sort((left, right) => left.number - right.number),
    [seasons]
  )

  const [baseSeasonId, setBaseSeasonId] = useState('')
  const [comparedSeasonId, setComparedSeasonId] = useState('')
  const [evolution, setEvolution] = useState<EvolutionRankingDto | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  // Sempre que a página/lista de temporadas muda, volta ao par padrão:
  // temporada mais recente (ou selecionada) contra a imediatamente anterior.
  useEffect(() => {
    if (sortedSeasons.length === 0) {
      setBaseSeasonId('')
      setComparedSeasonId('')
      return
    }

    const requested = defaultComparedSeasonId
      ? sortedSeasons.find(season => season.id === defaultComparedSeasonId)
      : null
    const target = requested ?? sortedSeasons[sortedSeasons.length - 1]
    const previous = findPreviousSeason(sortedSeasons, target)

    setComparedSeasonId(target.id)
    setBaseSeasonId(previous?.id ?? '')
  }, [sortedSeasons, defaultComparedSeasonId])

  useEffect(() => {
    if (!baseSeasonId || !comparedSeasonId) {
      setEvolution(null)
      setError(null)
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setError(null)

    api.rankings
      .evolution({ baseSeasonId, comparedSeasonId })
      .then(result => {
        if (active) setEvolution(result)
      })
      .catch(reason => {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : 'Não foi possível comparar as temporadas selecionadas.'
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [baseSeasonId, comparedSeasonId, reloadKey])

  function handleBaseChange(nextId: string) {
    setBaseSeasonId(nextId)

    if (nextId === comparedSeasonId) {
      const target = sortedSeasons.find(season => season.id === nextId)
      const alternative = target
        ? findNextSeason(sortedSeasons, target) ?? findPreviousSeason(sortedSeasons, target)
        : null

      if (alternative) setComparedSeasonId(alternative.id)
    }
  }

  function handleComparedChange(nextId: string) {
    setComparedSeasonId(nextId)

    if (nextId === baseSeasonId) {
      const target = sortedSeasons.find(season => season.id === nextId)
      const alternative = target
        ? findPreviousSeason(sortedSeasons, target) ?? findNextSeason(sortedSeasons, target)
        : null

      if (alternative) setBaseSeasonId(alternative.id)
    }
  }

  const baseSeason = sortedSeasons.find(season => season.id === baseSeasonId) ?? null
  const comparedSeason = sortedSeasons.find(season => season.id === comparedSeasonId) ?? null
  const hasPair = Boolean(baseSeason && comparedSeason)
  const waitingForDefaultPair =
    sortedSeasons.length >= 2 && (!baseSeasonId || !comparedSeasonId) && !error

  return (
    <div className="evolution-comparison">
      {sortedSeasons.length > 0 && (
        <div className="evolution-compare" role="group" aria-label="Comparar temporadas">
          <label className="select-field evolution-select">
            <span>
              Temporada base <em>De</em>
            </span>
            <select
              value={baseSeasonId}
              onChange={event => handleBaseChange(event.target.value)}
              disabled={sortedSeasons.length < 2}
            >
              {sortedSeasons.length < 2 && <option value="">Sem temporada anterior</option>}
              {sortedSeasons.map(season => (
                <option key={season.id} value={season.id}>
                  T{season.number} — {season.name}
                </option>
              ))}
            </select>
          </label>

          <span className="evolution-compare-arrow" aria-hidden="true">
            <i className="fa-solid fa-arrow-right" />
          </span>

          <label className="select-field evolution-select">
            <span>
              Temporada comparada <em>Para</em>
            </span>
            <select
              value={comparedSeasonId}
              onChange={event => handleComparedChange(event.target.value)}
            >
              {sortedSeasons.map(season => (
                <option key={season.id} value={season.id}>
                  T{season.number} — {season.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {hasPair && (
        <p className="evolution-caption">
          Comparando <strong>T{baseSeason!.number} · {baseSeason!.name}</strong> com{' '}
          <strong>T{comparedSeason!.number} · {comparedSeason!.name}</strong>
        </p>
      )}

      {error ? (
        <ErrorState message={error} onRetry={() => setReloadKey(current => current + 1)} />
      ) : loading || waitingForDefaultPair ? (
        <LoadingState label="Calculando evolução…" />
      ) : (
        <EvolutionTable
          entries={evolution?.ranking ?? []}
          limit={limit}
          emptyDescription={
            hasPair
              ? 'Nenhum membro possui pontuação nas duas temporadas comparadas.'
              : singleSeasonDescription
          }
        />
      )}
    </div>
  )
}
