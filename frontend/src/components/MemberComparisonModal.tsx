import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api/client'
import type {
  ClubDto,
  MemberDetailDto,
  MemberDto,
  MemberHistoryEntryDto
} from '../api/types'
import { Avatar, PatenteBadge } from './Badges'
import { ErrorState, LoadingState } from './States'
import { formatPoints, normalizeText } from '../lib/format'
import { patenteFor } from '../lib/patente'

const averageFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2
})

function formatAverage(value: number): string {
  return averageFormatter.format(Number.isFinite(value) ? value : 0)
}

function safePoints(value: number): number {
  return Number.isFinite(value) ? value : 0
}

interface MemberStats {
  member: MemberDto
  history: MemberHistoryEntryDto[]
  totalPoints: number
  seasonsPlayed: number
  average: number
  averagePatente: string | null
}

function buildStats(detail: MemberDetailDto): MemberStats {
  const history = [...detail.history].sort((left, right) => left.seasonNumber - right.seasonNumber)
  const totalPoints = Number.isFinite(detail.member.totalPoints)
    ? detail.member.totalPoints
    : history.reduce((sum, entry) => sum + safePoints(entry.points), 0)
  const seasonsPlayed =
    history.length > 0
      ? history.length
      : Number.isFinite(detail.member.seasonsPlayed)
        ? detail.member.seasonsPlayed
        : 0
  const average = seasonsPlayed > 0 ? totalPoints / seasonsPlayed : 0

  return {
    member: detail.member,
    history,
    totalPoints,
    seasonsPlayed,
    average: Number.isFinite(average) ? average : 0,
    averagePatente: seasonsPlayed > 0 ? patenteFor(average) : null
  }
}

function barWidth(points: number, maxPoints: number): number {
  if (!Number.isFinite(points) || points <= 0) return 0
  return Math.min(100, Math.max(4, (points / Math.max(1, maxPoints)) * 100))
}

function SeasonScoreCell({
  points,
  maxPoints,
  tone
}: {
  points: number | null
  maxPoints: number
  tone: 'a' | 'b'
}) {
  if (points === null) {
    return <span className="compare-season-absent">Não participou</span>
  }

  return (
    <div className="compare-season-score">
      <strong>
        {formatPoints(points)} <small>pts</small>
      </strong>
      <div className="compare-bar-track" aria-hidden="true">
        <span
          className={`compare-bar-fill compare-bar-${tone}`}
          style={{ width: `${barWidth(points, maxPoints)}%` }}
        />
      </div>
    </div>
  )
}

function MemberSummaryCard({
  label,
  tone,
  stats,
  totalWinner,
  averageWinner
}: {
  label: string
  tone: 'a' | 'b'
  stats: MemberStats
  totalWinner: boolean
  averageWinner: boolean
}) {
  const highlighted = totalWinner || averageWinner

  return (
    <article
      className={`compare-member-card compare-member-${tone}${
        highlighted ? ' has-highlight' : ''
      }`}
    >
      <div className="compare-member-head">
        <Avatar clubName={stats.member.currentClubName} color={stats.member.currentClubColor} />
        <div className="compare-member-identity">
          <span className="eyebrow">{label}</span>
          <strong>{stats.member.name}</strong>
        </div>
      </div>

      {highlighted && (
        <div className="compare-member-badges">
          {totalWinner && (
            <span className="compare-win-badge">
              <i className="fa-solid fa-trophy" aria-hidden="true" /> Mais pontos
            </span>
          )}
          {averageWinner && (
            <span className="compare-win-badge compare-win-badge-avg">
              <i className="fa-solid fa-chart-line" aria-hidden="true" /> Maior média
            </span>
          )}
        </div>
      )}

      <div className="compare-member-club">
        <span className="eyebrow">Clube atual</span>
        <strong>{stats.member.currentClubName}</strong>
      </div>

      <div className="compare-stat-pair">
        <div className={`compare-stat${totalWinner ? ' is-highlighted' : ''}`}>
          <span className="eyebrow">Total acumulado</span>
          <strong>
            {formatPoints(stats.totalPoints)} <small>pts</small>
          </strong>
        </div>

        <div className={`compare-stat${averageWinner ? ' is-highlighted' : ''}`}>
          <span className="eyebrow">Média por temporada</span>
          <strong>
            {formatAverage(stats.average)} <small>pts</small>
          </strong>
          <span className="compare-stat-hint">
            {stats.seasonsPlayed > 0
              ? `${formatPoints(stats.seasonsPlayed)} ${
                  stats.seasonsPlayed === 1 ? 'temporada pontuada' : 'temporadas pontuadas'
                }`
              : 'Sem participações pontuadas'}
          </span>
        </div>
      </div>

      <div className="compare-patente-row">
        <span className="eyebrow">Patente pela média</span>
        {stats.averagePatente ? (
          <PatenteBadge patente={stats.averagePatente} small />
        ) : (
          <span className="muted">Sem patente</span>
        )}
      </div>
    </article>
  )
}

interface SeasonRow {
  number: number
  name: string
  aPoints: number | null
  bPoints: number | null
}

function ComparisonResults({ statsA, statsB }: { statsA: MemberStats; statsB: MemberStats }) {
  const totalDiff = Math.abs(statsA.totalPoints - statsB.totalPoints)
  const totalWinner =
    totalDiff > 0 ? (statsA.totalPoints > statsB.totalPoints ? statsA : statsB) : null

  const averageDiff = Math.abs(statsA.average - statsB.average)
  const averageWinner =
    averageDiff > 1e-9 ? (statsA.average > statsB.average ? statsA : statsB) : null

  const historyA = useMemo(
    () => new Map(statsA.history.map(entry => [entry.seasonNumber, entry])),
    [statsA.history]
  )
  const historyB = useMemo(
    () => new Map(statsB.history.map(entry => [entry.seasonNumber, entry])),
    [statsB.history]
  )

  const seasonNumbers = Array.from(new Set([...historyA.keys(), ...historyB.keys()])).sort(
    (left, right) => left - right
  )

  const rows: SeasonRow[] = seasonNumbers.map(number => {
    const entryA = historyA.get(number)
    const entryB = historyB.get(number)
    const name = entryA?.seasonName ?? entryB?.seasonName ?? `Temporada ${number}`

    return {
      number,
      name,
      aPoints: entryA ? safePoints(entryA.points) : null,
      bPoints: entryB ? safePoints(entryB.points) : null
    }
  })

  const maxSeasonPoints = rows.reduce(
    (max, row) => Math.max(max, row.aPoints ?? 0, row.bPoints ?? 0),
    1
  )

  return (
    <div className="compare-content">
      <section aria-label="Resumo dos membros">
        <div className="compare-members-grid">
          <MemberSummaryCard
            label="Membro A"
            tone="a"
            stats={statsA}
            totalWinner={totalWinner?.member.id === statsA.member.id}
            averageWinner={averageWinner?.member.id === statsA.member.id}
          />
          <MemberSummaryCard
            label="Membro B"
            tone="b"
            stats={statsB}
            totalWinner={totalWinner?.member.id === statsB.member.id}
            averageWinner={averageWinner?.member.id === statsB.member.id}
          />
        </div>
      </section>

      <section className="compare-block" aria-label="Quem se saiu melhor">
        <div className="compare-section-head">
          <span className="eyebrow">Destaques</span>
          <h3>Quem se saiu melhor</h3>
        </div>

        <div className="compare-highlights">
          <div className={`compare-highlight${totalWinner ? '' : ' is-tie'}`}>
            <span className="compare-highlight-icon" aria-hidden="true">
              <i className="fa-solid fa-trophy" />
            </span>
            <div>
              <span className="eyebrow">Mais pontos</span>
              <strong>{totalWinner ? totalWinner.member.name : 'Empate'}</strong>
              <span className="compare-highlight-diff">
                {totalWinner
                  ? `${formatPoints(totalDiff)} pts de vantagem`
                  : 'Mesma pontuação acumulada'}
              </span>
            </div>
          </div>

          <div className={`compare-highlight${averageWinner ? '' : ' is-tie'}`}>
            <span className="compare-highlight-icon compare-highlight-icon-avg" aria-hidden="true">
              <i className="fa-solid fa-chart-line" />
            </span>
            <div>
              <span className="eyebrow">Maior média</span>
              <strong>{averageWinner ? averageWinner.member.name : 'Empate'}</strong>
              <span className="compare-highlight-diff">
                {averageWinner
                  ? `${formatAverage(averageDiff)} pts/temporada de vantagem`
                  : 'Mesma média por temporada'}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="compare-block" aria-label="Evolução por temporada">
        <div className="compare-section-head">
          <span className="eyebrow">Evolução</span>
          <h3>Desempenho por temporada</h3>
        </div>

        {rows.length === 0 ? (
          <div className="state-box state-empty compare-empty compare-empty-compact">
            <span className="state-icon" aria-hidden="true">
              <i className="fa-solid fa-chart-column" />
            </span>
            <h3>Nenhuma temporada pontuada</h3>
            <p>Nenhum dos membros selecionados possui pontuação registrada.</p>
          </div>
        ) : (
          <div className="compare-season-card">
            <div className="table-wrap">
              <table className="data-table compare-season-table">
                <thead>
                  <tr>
                    <th scope="col">Temporada</th>
                    <th scope="col">
                      <span className="compare-table-head">
                        <span className="compare-dot compare-dot-a" aria-hidden="true" />
                        {statsA.member.name}
                      </span>
                    </th>
                    <th scope="col">
                      <span className="compare-table-head">
                        <span className="compare-dot compare-dot-b" aria-hidden="true" />
                        {statsB.member.name}
                      </span>
                    </th>
                    <th scope="col">Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(row => {
                    const bothParticipated = row.aPoints !== null && row.bPoints !== null

                    return (
                      <tr key={row.number}>
                        <td data-label="">
                          <div className="compare-season-label">
                            <strong>T{row.number}</strong>
                            <span>{row.name}</span>
                          </div>
                        </td>
                        <td data-label={`A · ${statsA.member.name}`}>
                          <SeasonScoreCell points={row.aPoints} maxPoints={maxSeasonPoints} tone="a" />
                        </td>
                        <td data-label={`B · ${statsB.member.name}`}>
                          <SeasonScoreCell points={row.bPoints} maxPoints={maxSeasonPoints} tone="b" />
                        </td>
                        <td className="compare-result-cell" data-label="Resultado">
                          {bothParticipated ? (
                            row.aPoints === row.bPoints ? (
                              <span className="round-result round-tie">
                                <i className="fa-solid fa-equals" aria-hidden="true" /> Empate
                              </span>
                            ) : (
                              <span
                                className={`round-result ${
                                  row.aPoints! > row.bPoints! ? 'round-a' : 'round-b'
                                }`}
                              >
                                <i className="fa-solid fa-trophy" aria-hidden="true" />
                                {row.aPoints! > row.bPoints!
                                  ? statsA.member.name
                                  : statsB.member.name}
                              </span>
                            )
                          ) : row.aPoints !== null ? (
                            <span className="round-result round-a">
                              <i className="fa-solid fa-user-check" aria-hidden="true" />
                              <span>
                                <strong>{statsA.member.name}</strong>
                                <small> · único participante</small>
                              </span>
                            </span>
                          ) : row.bPoints !== null ? (
                            <span className="round-result round-b">
                              <i className="fa-solid fa-user-check" aria-hidden="true" />
                              <span>
                                <strong>{statsB.member.name}</strong>
                                <small> · único participante</small>
                              </span>
                            </span>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

export function MemberComparisonModal({
  members,
  clubs,
  onClose
}: {
  members: MemberDto[]
  clubs: ClubDto[]
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const [memberAId, setMemberAId] = useState('')
  const [memberBId, setMemberBId] = useState('')
  const [memberSearch, setMemberSearch] = useState('')
  const [clubFilter, setClubFilter] = useState('')
  const [comparison, setComparison] = useState<{
    a: MemberDetailDto
    b: MemberDetailDto
  } | null>(null)
  const [loadingComparison, setLoadingComparison] = useState(false)
  const [comparisonError, setComparisonError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onCloseRef.current()
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previousFocus?.focus()
    }
  }, [])

  const filteredMembers = useMemo(() => {
    const term = normalizeText(memberSearch.trim())

    return members
      .filter(member => (clubFilter ? member.currentClubId === clubFilter : true))
      .filter(member => (term ? normalizeText(member.name).includes(term) : true))
      .sort((left, right) =>
        left.name.localeCompare(right.name, 'pt-BR', { sensitivity: 'base' })
      )
  }, [members, memberSearch, clubFilter])

  function keepSelected(list: MemberDto[], selectedId: string): MemberDto[] {
    if (!selectedId || list.some(member => member.id === selectedId)) return list
    const selected = members.find(member => member.id === selectedId)
    return selected ? [selected, ...list] : list
  }

  const optionsA = keepSelected(filteredMembers, memberAId)
  const optionsB = keepSelected(filteredMembers, memberBId)
  const bothSelected = Boolean(memberAId && memberBId && memberAId !== memberBId)

  useEffect(() => {
    if (!bothSelected) {
      setComparison(null)
      setComparisonError(null)
      setLoadingComparison(false)
      return
    }

    let active = true
    setLoadingComparison(true)
    setComparisonError(null)

    Promise.all([api.members.get(memberAId), api.members.get(memberBId)])
      .then(([a, b]) => {
        if (active) setComparison({ a, b })
      })
      .catch((reason: unknown) => {
        if (active) {
          setComparison(null)
          setComparisonError(
            reason instanceof Error
              ? reason.message
              : 'Não foi possível carregar os dados dos membros selecionados.'
          )
        }
      })
      .finally(() => {
        if (active) setLoadingComparison(false)
      })

    return () => {
      active = false
    }
  }, [memberAId, memberBId, bothSelected, reloadKey])

  function handleMemberAChange(nextId: string) {
    setMemberAId(nextId)
    setComparison(null)
    setComparisonError(null)
    if (nextId && nextId === memberBId) setMemberBId('')
  }

  function handleMemberBChange(nextId: string) {
    setMemberBId(nextId)
    setComparison(null)
    setComparisonError(null)
    if (nextId && nextId === memberAId) setMemberAId('')
  }

  const statsA =
    comparison && comparison.a.member.id === memberAId ? buildStats(comparison.a) : null
  const statsB =
    comparison && comparison.b.member.id === memberBId ? buildStats(comparison.b) : null
  const hasFreshComparison = Boolean(statsA && statsB)

  return (
    <div
      className="modal-overlay"
      onClick={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className="modal-card compare-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-compare-title"
        tabIndex={-1}
      >
        <header className="modal-head">
          <div className="modal-heading">
            <span className="modal-icon" aria-hidden="true">
              <i className="fa-solid fa-code-compare" />
            </span>
            <div>
              <span className="eyebrow">Comparação</span>
              <h2 id="member-compare-title">Comparar membros</h2>
              <p className="section-subtitle">
                Compare pontos, médias, patente e o desempenho temporada a temporada.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Fechar comparação"
            title="Fechar"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </header>

        <div className="modal-body">
          {members.length < 2 ? (
            <div className="state-box state-empty compare-empty">
              <span className="state-icon" aria-hidden="true">
                <i className="fa-solid fa-users" />
              </span>
              <h3>Membros insuficientes</h3>
              <p>É necessário ter pelo menos dois membros cadastrados para comparar.</p>
            </div>
          ) : (
            <>
              <div className="compare-picker">
                <div className="compare-picker-filters">
                  <label className="search-field">
                    <span className="sr-only">Buscar membro por nome</span>
                    <span className="search-icon" aria-hidden="true">
                      <i className="fa-solid fa-magnifying-glass" />
                    </span>
                    <input
                      type="search"
                      value={memberSearch}
                      onChange={event => setMemberSearch(event.target.value)}
                      placeholder="Buscar membro por nome…"
                    />
                  </label>

                  <label className="select-field compare-club-filter">
                    <span>Clube (opcional)</span>
                    <select
                      value={clubFilter}
                      onChange={event => setClubFilter(event.target.value)}
                    >
                      <option value="">Todos os clubes</option>
                      {clubs.map(club => (
                        <option key={club.id} value={club.id}>
                          {club.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="compare-picker-selects">
                  <label className="select-field">
                    <span>Membro A</span>
                    <select
                      value={memberAId}
                      onChange={event => handleMemberAChange(event.target.value)}
                    >
                      <option value="">Selecione um membro</option>
                      {optionsA.map(member => (
                        <option key={member.id} value={member.id} disabled={member.id === memberBId}>
                          {member.name} — {member.currentClubName}
                        </option>
                      ))}
                    </select>
                  </label>

                  <span className="compare-picker-vs" aria-hidden="true">
                    VS
                  </span>

                  <label className="select-field">
                    <span>Membro B</span>
                    <select
                      value={memberBId}
                      onChange={event => handleMemberBChange(event.target.value)}
                    >
                      <option value="">Selecione um membro</option>
                      {optionsB.map(member => (
                        <option key={member.id} value={member.id} disabled={member.id === memberAId}>
                          {member.name} — {member.currentClubName}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <p className="compare-picker-hint">
                  <i className="fa-solid fa-circle-info" aria-hidden="true" />
                  Use “Todos os clubes” para comparar membros de clubes diferentes.
                </p>
              </div>

              {!bothSelected ? (
                <div className="state-box state-empty compare-empty">
                  <span className="state-icon" aria-hidden="true">
                    <i className="fa-solid fa-code-compare" />
                  </span>
                  <h3>Selecione dois membros</h3>
                  <p>Escolha um membro em cada campo acima para ver a comparação lado a lado.</p>
                </div>
              ) : comparisonError ? (
                <ErrorState
                  message={comparisonError}
                  onRetry={() => setReloadKey(current => current + 1)}
                />
              ) : loadingComparison || !hasFreshComparison || !statsA || !statsB ? (
                <LoadingState label="Carregando comparação…" />
              ) : (
                <ComparisonResults statsA={statsA} statsB={statsB} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
