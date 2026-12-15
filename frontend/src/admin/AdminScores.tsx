import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api/client'
import type { ClubDto, MemberDto, ScoreDto, SeasonDto } from '../api/types'
import { PatenteBadge } from '../components/Badges'
import { Alert, EmptyState, ErrorState, LoadingState } from '../components/States'
import { formatPoints, normalizeText } from '../lib/format'
import { patenteFor } from '../lib/patente'

interface ScoreDraft {
  points: string
  clubId: string
}

export function AdminScores({
  token,
  onGoToSeasons
}: {
  token: string
  onGoToSeasons: () => void
}) {
  const [seasons, setSeasons] = useState<SeasonDto[]>([])
  const [clubs, setClubs] = useState<ClubDto[]>([])
  const [members, setMembers] = useState<MemberDto[]>([])
  const [seasonId, setSeasonId] = useState('')
  const [scores, setScores] = useState<ScoreDto[]>([])
  const [loadingBase, setLoadingBase] = useState(true)
  const [loadingScores, setLoadingScores] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [clubFilter, setClubFilter] = useState('')
  const [onlyPending, setOnlyPending] = useState(false)
  const [drafts, setDrafts] = useState<Record<string, ScoreDraft>>({})
  const [scoresVersion, setScoresVersion] = useState(0)

  useEffect(() => {
    let active = true

    async function loadBase() {
      setLoadingBase(true)

      try {
        const [seasonsResult, clubsResult, membersResult] = await Promise.all([
          api.seasons.list(),
          api.clubs.list(),
          api.members.list()
        ])

        if (!active) return

        setSeasons(seasonsResult)
        setClubs(clubsResult)
        setMembers(membersResult)
        setSeasonId(current => current || seasonsResult[seasonsResult.length - 1]?.id || '')
        setError(null)
      } catch (reason) {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'Erro ao carregar dados.')
        }
      } finally {
        if (active) setLoadingBase(false)
      }
    }

    void loadBase()

    return () => {
      active = false
    }
  }, [])

  const lastSeasonRef = useRef(seasonId)

  useEffect(() => {
    if (!seasonId) {
      setScores([])
      return
    }

    // Troca de temporada limpa a tabela; recarregar após salvar mantém as linhas
    // visíveis para não perder o feedback "Salvo" nem causar piscadas na tela.
    const seasonChanged = lastSeasonRef.current !== seasonId
    lastSeasonRef.current = seasonId

    let active = true
    setLoadingScores(true)
    if (seasonChanged) {
      setScores([])
      setDrafts({})
    }

    api.scores
      .bySeason(seasonId)
      .then(result => {
        if (active) setScores(result)
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'Erro ao carregar lançamentos.')
        }
      })
      .finally(() => {
        if (active) setLoadingScores(false)
      })

    return () => {
      active = false
    }
  }, [seasonId, scoresVersion])

  const scoreMap = useMemo(
    () => new Map(scores.map(score => [score.memberId, score])),
    [scores]
  )

  const filteredMembers = useMemo(() => {
    const term = normalizeText(search.trim())

    return members
      .filter(member => (clubFilter ? member.currentClubId === clubFilter : true))
      .filter(member => (term ? normalizeText(member.name).includes(term) : true))
      .filter(member => (onlyPending ? !scoreMap.has(member.id) : true))
      .sort((left, right) => left.name.localeCompare(right.name, 'pt-BR'))
  }, [members, search, clubFilter, onlyPending, scoreMap])

  const selectedSeason = seasons.find(season => season.id === seasonId) ?? null

  if (loadingBase) {
    return (
      <section className="admin-panel">
        <LoadingState label="Carregando dados para lançamento…" />
      </section>
    )
  }

  if (error && seasons.length === 0) {
    return (
      <section className="admin-panel">
        <ErrorState message={error} onRetry={() => setScoresVersion(version => version + 1)} />
      </section>
    )
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <h2>Pontuações</h2>
          <p className="section-subtitle">
            Lance ou atualize a pontuação final de cada membro na temporada. A patente é calculada
            automaticamente.
          </p>
        </div>
      </div>

      {error && <Alert kind="error">{error}</Alert>}

      {seasons.length === 0 ? (
        <EmptyState
          title="Crie uma temporada primeiro"
          description="A pontuação sempre pertence a uma temporada. Crie a primeira e volte para lançar os pontos."
        >
          <button type="button" className="btn btn-primary btn-sm" onClick={onGoToSeasons}>
            Ir para Temporadas
          </button>
        </EmptyState>
      ) : (
        <>
          {selectedSeason && (
            <p className="muted">
              Temporada selecionada: <strong>{selectedSeason.name}</strong> · T{selectedSeason.number}
              {' '}· {scores.length} de {members.length} membros pontuados
            </p>
          )}

          <div className="score-toolbar">
            <label className="select-field">
              <span>Temporada</span>
              <select value={seasonId} onChange={event => setSeasonId(event.target.value)}>
                {seasons.map(season => (
                  <option key={season.id} value={season.id}>
                    {season.name} (T{season.number})
                  </option>
                ))}
              </select>
            </label>

            <label className="select-field">
              <span>Clube</span>
              <select value={clubFilter} onChange={event => setClubFilter(event.target.value)}>
                <option value="">Todos os clubes</option>
                {clubs.map(club => (
                  <option key={club.id} value={club.id}>
                    {club.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="search-field">
              <span className="sr-only">Buscar membro</span>
              <span className="search-icon" aria-hidden="true"><i className="fa-solid fa-magnifying-glass" /></span>
              <input
                type="search"
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Buscar membro…"
              />
            </label>

            <label className="check-field">
              <input
                type="checkbox"
                checked={onlyPending}
                onChange={event => setOnlyPending(event.target.checked)}
              />
              Somente sem pontuação
            </label>

            <span className="filter-result">
              {filteredMembers.length} {filteredMembers.length === 1 ? 'membro' : 'membros'}
            </span>
          </div>

          {clubs.length === 0 ? (
            <Alert kind="info">
              Cadastre clubes antes de lançar pontuações. O clube do lançamento fica registrado no
              histórico.
            </Alert>
          ) : members.length === 0 ? (
            <Alert kind="info">Cadastre membros antes de lançar pontuações.</Alert>
          ) : loadingScores && scores.length === 0 ? (
            <LoadingState label="Carregando lançamentos…" />
          ) : filteredMembers.length === 0 ? (
            <EmptyState
              title="Nenhum membro encontrado"
              description="Ajuste a busca, o clube ou desmarque o filtro de pendentes."
            />
          ) : (
            <>
              <p className="muted admin-hint">
                O clube sugerido é o clube atual do membro. Ao editar um lançamento antigo, o clube já
                registrado é mantido — altere apenas se necessário.
              </p>

              <div className="card">
                <div className="table-wrap">
                  <table className="data-table score-table">
                    <thead>
                      <tr>
                        <th scope="col">Membro</th>
                        <th scope="col">Clube no lançamento</th>
                        <th scope="col">Pontuação</th>
                        <th scope="col">Patente</th>
                        <th scope="col">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMembers.map(member => (
                        <ScoreRow
                          key={`${seasonId}-${member.id}`}
                          member={member}
                          score={scoreMap.get(member.id)}
                          clubs={clubs}
                          seasonId={seasonId}
                          token={token}
                          draft={drafts[member.id]}
                          onDraftChange={draft =>
                            setDrafts(current => ({ ...current, [member.id]: draft }))
                          }
                          onDraftClear={() =>
                            setDrafts(current => {
                              if (!(member.id in current)) return current
                              const next = { ...current }
                              delete next[member.id]
                              return next
                            })
                          }
                          onChanged={() => setScoresVersion(version => version + 1)}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <p className="muted admin-hint">
                Total lançado: <strong>{formatPoints(scores.reduce((sum, score) => sum + score.points, 0))}</strong>{' '}
                pontos.
              </p>
            </>
          )}
        </>
      )}
    </section>
  )
}

function ScoreRow({
  member,
  score,
  clubs,
  seasonId,
  token,
  draft,
  onDraftChange,
  onDraftClear,
  onChanged
}: {
  member: MemberDto
  score: ScoreDto | undefined
  clubs: ClubDto[]
  seasonId: string
  token: string
  draft?: ScoreDraft
  onDraftChange: (draft: ScoreDraft) => void
  onDraftClear: () => void
  onChanged: () => void
}) {
  const [points, setPoints] = useState(draft?.points ?? (score ? String(score.points) : ''))
  const [clubId, setClubId] = useState(
    draft?.clubId ?? score?.clubId ?? member.currentClubId
  )
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    setPoints(draft?.points ?? (score ? String(score.points) : ''))
    setClubId(draft?.clubId ?? score?.clubId ?? member.currentClubId)
  }, [draft?.points, draft?.clubId, score?.id, score?.points, score?.clubId, member.currentClubId])

  const parsed = points.trim() === '' ? null : Number(points)
  const valid =
    parsed !== null && Number.isInteger(parsed) && parsed >= 0 && parsed <= 1_000_000
  const preview = valid && parsed !== null ? patenteFor(parsed) : null

  async function save() {
    if (!valid || parsed === null) {
      setFeedback({ kind: 'error', text: 'Use um inteiro entre 0 e 1.000.000.' })
      return
    }

    setBusy(true)
    setFeedback(null)

    try {
      await api.scores.upsert(seasonId, member.id, parsed, clubId, token)
      setFeedback({ kind: 'success', text: 'Salvo' })
      onChanged()
    } catch (reason) {
      setFeedback({
        kind: 'error',
        text: reason instanceof Error ? reason.message : 'Erro ao salvar.'
      })
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!score) return
    if (!window.confirm(`Remover a pontuação de ${member.name} nesta temporada?`)) return

    setBusy(true)
    setFeedback(null)

    try {
      await api.scores.remove(score.id, token)
      onDraftClear()
      setFeedback({ kind: 'success', text: 'Removido' })
      onChanged()
    } catch (reason) {
      setFeedback({
        kind: 'error',
        text: reason instanceof Error ? reason.message : 'Erro ao remover.'
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <tr>
      <td className="cell-primary" data-label="">
        <strong>{member.name}</strong>
        <span className="table-sub">Clube atual: {member.currentClubName}</span>
      </td>
      <td data-label="Clube no lançamento">
        <select
          className="inline-input"
          value={clubId}
          onChange={event => {
            const nextClubId = event.target.value
            setClubId(nextClubId)
            onDraftChange({ points, clubId: nextClubId })
          }}
          aria-label={`Clube do lançamento de ${member.name}`}
        >
          {clubs.map(club => (
            <option key={club.id} value={club.id}>
              {club.name}
            </option>
          ))}
        </select>
      </td>
      <td data-label="Pontuação">
        <input
          className={`score-input${feedback?.kind === 'error' ? ' has-error' : ''}`}
          type="number"
          min={0}
          max={1000000}
          step={1}
          value={points}
          onChange={event => {
            const nextPoints = event.target.value
            setPoints(nextPoints)
            onDraftChange({ points: nextPoints, clubId })
          }}
          placeholder="—"
          aria-label={`Pontuação de ${member.name}`}
        />
        {feedback && <span className={`row-status ${feedback.kind}`}>{feedback.text}</span>}
      </td>
      <td data-label="Patente">
        <PatenteBadge patente={preview ?? score?.patente ?? null} small />
        {preview && (!score || preview !== score.patente) && (
          <span className="delta-caption">prévia</span>
        )}
      </td>
      <td className="cell-actions" data-label="">
        <div className="row-actions">
          <button
            type="button"
            className="btn btn-primary btn-xs"
            onClick={() => void save()}
            disabled={busy || !valid}
          >
            {busy ? 'Salvando…' : 'Salvar'}
          </button>
          {score && (
            <button
              type="button"
              className="btn btn-danger btn-xs"
              onClick={() => void remove()}
              disabled={busy}
            >
              Limpar
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}
