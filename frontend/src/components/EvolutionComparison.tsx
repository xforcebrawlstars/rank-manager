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

  const baseSeason = sortedSeasons.find(season => season.id === baseSeasonId) ?? null
  const comparedSeason = sortedSeasons.find(season => season.id === comparedSeasonId) ?? null
  const hasPair = Boolean(baseSeason && comparedSeason && baseSeason.number < comparedSeason.number)
  const waitingForDefaultPair =
    sortedSeasons.length >= 2 && !comparedSeasonId && !error

  const hasBaseOption = Boolean(
    comparedSeason && sortedSeasons.some(season => season.number < comparedSeason.number)
  )
  const hasComparedOption = baseSeason
    ? sortedSeasons.some(season => season.number > baseSeason.number)
    : sortedSeasons.some(season => findPreviousSeason(sortedSeasons, season) !== null)

  useEffect(() => {
    const base = sortedSeasons.find(season => season.id === baseSeasonId)
    const compared = sortedSeasons.find(season => season.id === comparedSeasonId)

    if (!base || !compared || base.number >= compared.number) {
      setEvolution(null)
      setError(null)
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setError(null)

    api.rankings
      .evolution({ baseSeasonId: base.id, comparedSeasonId: compared.id })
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
  }, [baseSeasonId, comparedSeasonId, sortedSeasons, reloadKey])

  function handleBaseChange(nextBaseId: string) {
    const nextBase = sortedSeasons.find(season => season.id === nextBaseId)
    if (!nextBase) return

    const currentCompared = sortedSeasons.find(season => season.id === comparedSeasonId)
    if (currentCompared && nextBase.number < currentCompared.number) {
      setBaseSeasonId(nextBase.id)
      return
    }

    const nextCompared = findNextSeason(sortedSeasons, nextBase)
    if (!nextCompared) return

    setBaseSeasonId(nextBase.id)
    setComparedSeasonId(nextCompared.id)
  }

  function handleComparedChange(nextComparedId: string) {
    const nextCompared = sortedSeasons.find(season => season.id === nextComparedId)
    if (!nextCompared) return

    const currentBase = sortedSeasons.find(season => season.id === baseSeasonId)
    if (currentBase && currentBase.number < nextCompared.number) {
      setComparedSeasonId(nextCompared.id)
      return
    }

    const nextBase = findPreviousSeason(sortedSeasons, nextCompared)
    if (!nextBase) return

    setComparedSeasonId(nextCompared.id)
    setBaseSeasonId(nextBase.id)
  }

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
              disabled={!hasBaseOption}
            >
              {!baseSeason && (
                <option value="" disabled>
                  {comparedSeason ? 'Sem temporada anterior' : 'Selecione uma temporada'}
                </option>
              )}
              {sortedSeasons.map(season => (
                <option
                  key={season.id}
                  value={season.id}
                  disabled={
                    comparedSeason
                      ? season.number >= comparedSeason.number
                      : !findNextSeason(sortedSeasons, season)
                  }
                >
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
              disabled={!hasComparedOption}
            >
              {!comparedSeason && (
                <option value="" disabled>
                  Selecione uma temporada
                </option>
              )}
              {sortedSeasons.map(season => (
                <option
                  key={season.id}
                  value={season.id}
                  disabled={
                    baseSeason
                      ? season.number <= baseSeason.number
                      : !findPreviousSeason(sortedSeasons, season)
                  }
                >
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
          entries={hasPair ? evolution?.ranking ?? [] : []}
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
