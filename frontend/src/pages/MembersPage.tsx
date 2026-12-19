import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { ClubDto, MemberDto, SeasonDto } from '../api/types'
import { Avatar, PatenteBadge } from '../components/Badges'
import { MemberComparisonModal } from '../components/MemberComparisonModal'
import { PageHeader } from '../components/PageHeader'
import { StatCard } from '../components/StatCard'
import { EmptyState, ErrorState, LoadingState } from '../components/States'
import { useApi } from '../hooks/useApi'
import { formatPoints, normalizeText } from '../lib/format'

interface MembersData {
  members: MemberDto[]
  clubs: ClubDto[]
  seasons: SeasonDto[]
}

export function MembersPage() {
  const state = useApi<MembersData>(async () => {
    const [members, clubs, seasons] = await Promise.all([
      api.members.list(),
      api.clubs.list(),
      api.seasons.list()
    ])

    return { members, clubs, seasons }
  }, [])

  const [search, setSearch] = useState('')
  const [clubFilter, setClubFilter] = useState('')
  const [compareOpen, setCompareOpen] = useState(false)

  if (state.loading) {
    return (
      <div className="container page">
        <LoadingState label="Carregando membros…" />
      </div>
    )
  }

  if (state.error || !state.data) {
    return (
      <div className="container page">
        <ErrorState message={state.error ?? 'Não foi possível carregar os membros.'} onRetry={state.reload} />
      </div>
    )
  }

  const { members, clubs, seasons } = state.data
  const term = normalizeText(search.trim())

  const filtered = members
    .filter(member => (clubFilter ? member.currentClubId === clubFilter : true))
    .filter(member => (term ? normalizeText(member.name).includes(term) : true))
    .sort((left, right) => right.totalPoints - left.totalPoints)

  const totalPoints = members.reduce((sum, member) => sum + member.totalPoints, 0)

  return (
    <>
    <div className="container page">
      <PageHeader
        eyebrow="Elenco da liga"
        title="Membros"
        description="Consulte o clube atual, a pontuação acumulada e a última patente de cada membro."
      />

      <section className="stat-grid" aria-label="Resumo de membros">
        <StatCard label="Membros" value={formatPoints(members.length)} hint="cadastrados" icon={<i className="fa-solid fa-users" />} />
        <StatCard label="Clubes" value={formatPoints(clubs.length)} hint="com membros" icon={<i className="fa-solid fa-shield-halved" />} />
        <StatCard label="Temporadas" value={formatPoints(seasons.length)} hint="registradas" icon={<i className="fa-solid fa-calendar-days" />} />
        <StatCard label="Pontos acumulados" value={formatPoints(totalPoints)} hint="de todos os membros" icon={<i className="fa-solid fa-bolt" />} />
      </section>

      <div className="filter-bar">
        <label className="search-field">
          <span className="sr-only">Buscar membro</span>
          <span className="search-icon" aria-hidden="true"><i className="fa-solid fa-magnifying-glass" /></span>
          <input
            type="search"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Buscar membro pelo nome…"
          />
        </label>

        <label className="select-field">
          <span>Clube atual</span>
          <select value={clubFilter} onChange={event => setClubFilter(event.target.value)}>
            <option value="">Todos os clubes</option>
            {clubs.map(club => (
              <option key={club.id} value={club.id}>
                {club.name}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className="btn btn-primary btn-sm compare-members-trigger"
          onClick={() => setCompareOpen(true)}
        >
          <i className="fa-solid fa-code-compare" aria-hidden="true" />
          Comparar membros
        </button>

        <span className="filter-result">
          {filtered.length} {filtered.length === 1 ? 'membro' : 'membros'}
        </span>
      </div>

      {members.length === 0 ? (
        <EmptyState
          title="Nenhum membro cadastrado"
          description="Cadastre clubes e membros no painel administrativo para começar."
        />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Membro</th>
                  <th scope="col">Clube atual</th>
                  <th scope="col" className="num">Temporadas</th>
                  <th scope="col" className="num">Total</th>
                  <th scope="col" className="num">Última temporada</th>
                  <th scope="col">Última patente</th>
                  <th scope="col"><span className="sr-only">Perfil</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(member => (
                  <tr key={member.id}>
                    <td className="cell-primary" data-label="">
                      <div className="member-cell">
                        <Avatar clubName={member.currentClubName} color={member.currentClubColor} />
                        <Link className="table-link" to={`/membros/${member.id}`}>
                          {member.name}
                        </Link>
                      </div>
                    </td>
                    <td className="muted" data-label="Clube atual">{member.currentClubName}</td>
                    <td className="num" data-label="Temporadas">{member.seasonsPlayed}</td>
                    <td className="num strong" data-label="Total">{formatPoints(member.totalPoints)}</td>
                    <td className="num" data-label="Última temporada">
                      {member.lastSeasonPoints === null ? <span className="muted">—</span> : formatPoints(member.lastSeasonPoints)}
                    </td>
                    <td data-label="Última patente">
                      <PatenteBadge patente={member.lastPatente} small />
                    </td>
                    <td className="cell-actions" data-label="">
                      <Link className="btn btn-ghost btn-xs" to={`/membros/${member.id}`}>
                        Ver perfil
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filtered.length === 0 && (
            <div className="state-box state-empty">
              <span className="state-icon" aria-hidden="true"><i className="fa-solid fa-magnifying-glass" /></span>
              <h3>Nenhum membro encontrado</h3>
              <p>Ajuste a busca ou o filtro de clube.</p>
            </div>
          )}
        </div>
      )}
    </div>

    {compareOpen && (
      <MemberComparisonModal
        members={members}
        clubs={clubs}
        onClose={() => setCompareOpen(false)}
      />
    )}
    </>
  )
}
