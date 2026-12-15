import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../api/client'
import type { ClubDto, MemberDto } from '../api/types'
import { Alert, EmptyState, LoadingState } from '../components/States'
import { formatPoints } from '../lib/format'

export function AdminMembers({ token }: { token: string }) {
  const [members, setMembers] = useState<MemberDto[]>([])
  const [clubs, setClubs] = useState<ClubDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [newClubId, setNewClubId] = useState('')
  const [busy, setBusy] = useState(false)

  async function load(showSpinner = true) {
    if (showSpinner) setLoading(true)
    try {
      const [membersResult, clubsResult] = await Promise.all([api.members.list(), api.clubs.list()])
      setMembers(membersResult)
      setClubs(clubsResult)
      setNewClubId(current => current || clubsResult[0]?.id || '')
      setError(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao carregar membros.')
    } finally {
      if (showSpinner) setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!newName.trim() || !newClubId) return

    setBusy(true)
    setError(null)
    setSuccess(null)

    try {
      await api.members.create(newName.trim(), newClubId, token)
      setNewName('')
      setSuccess('Membro cadastrado.')
      await load(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao cadastrar membro.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <h2>Membros</h2>
          <p className="section-subtitle">
            Cadastre membros e troque o clube quando necessário. O histórico de temporadas anteriores é
            preservado.
          </p>
        </div>
      </div>

      {error && <Alert kind="error">{error}</Alert>}
      {success && <Alert kind="success">{success}</Alert>}

      {!loading && clubs.length === 0 && (
        <Alert kind="info">
          Cadastre pelo menos um clube na aba <strong>Clubes</strong> antes de adicionar membros.
        </Alert>
      )}

      <form className="inline-form" onSubmit={handleCreate}>
        <label className="field grow">
          <span>Nome do membro</span>
          <input
            value={newName}
            onChange={event => setNewName(event.target.value)}
            maxLength={120}
            required
            placeholder="Ex.: Rafael Costa"
          />
        </label>

        <label className="field">
          <span>Clube inicial</span>
          <select
            value={newClubId}
            onChange={event => setNewClubId(event.target.value)}
            required
            disabled={clubs.length === 0}
          >
            {clubs.length === 0 && <option value="">Nenhum clube</option>}
            {clubs.map(club => (
              <option key={club.id} value={club.id}>
                {club.name}
              </option>
            ))}
          </select>
        </label>

        <button type="submit" className="btn btn-primary" disabled={busy || !newName.trim() || !newClubId}>
          Adicionar membro
        </button>
      </form>

      {loading ? (
        <LoadingState label="Carregando membros…" />
      ) : members.length === 0 ? (
        <EmptyState
          title="Nenhum membro cadastrado"
          description="Use o formulário acima para cadastrar o primeiro membro."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Membro</th>
                <th scope="col">Clube atual</th>
                <th scope="col" className="num">Temporadas</th>
                <th scope="col" className="num">Pontos</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {members.map(member => (
                <MemberRow
                  key={member.id}
                  member={member}
                  clubs={clubs}
                  token={token}
                  onChanged={() => load(false)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function MemberRow({
  member,
  clubs,
  token,
  onChanged
}: {
  member: MemberDto
  clubs: ClubDto[]
  token: string
  onChanged: () => Promise<void>
}) {
  const [name, setName] = useState(member.name)
  const [clubId, setClubId] = useState(member.currentClubId)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setName(member.name)
    setClubId(member.currentClubId)
  }, [member.name, member.currentClubId])

  const changed = name.trim() !== member.name || clubId !== member.currentClubId

  async function save() {
    if (!name.trim() || !clubId) return

    setBusy(true)
    setError(null)
    setFeedback(null)

    try {
      await api.members.update(member.id, name.trim(), clubId, token)
      setFeedback('Salvo')
      await onChanged()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao salvar.')
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!window.confirm(`Excluir o membro "${member.name}" e todo o histórico de pontuações?`)) return

    setBusy(true)
    setError(null)

    try {
      await api.members.remove(member.id, token)
      await onChanged()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao excluir.')
      setBusy(false)
    }
  }

  return (
    <tr>
      <td className="cell-primary" data-label="">
        <input
          className="inline-input"
          value={name}
          onChange={event => setName(event.target.value)}
          maxLength={120}
          aria-label={`Nome de ${member.name}`}
        />
        {error && <span className="row-error">{error}</span>}
      </td>
      <td data-label="Clube atual">
        <select
          className="inline-input"
          value={clubId}
          onChange={event => setClubId(event.target.value)}
          aria-label={`Clube de ${member.name}`}
        >
          {clubs.map(club => (
            <option key={club.id} value={club.id}>
              {club.name}
            </option>
          ))}
        </select>
      </td>
      <td className="num" data-label="Temporadas">{member.seasonsPlayed}</td>
      <td className="num" data-label="Pontos">{formatPoints(member.totalPoints)}</td>
      <td className="cell-actions" data-label="">
        <div className="row-actions">
          <button
            type="button"
            className="btn btn-primary btn-xs"
            onClick={() => void save()}
            disabled={busy || !changed || !name.trim()}
          >
            Salvar
          </button>
          <button
            type="button"
            className="btn btn-danger btn-xs"
            onClick={() => void remove()}
            disabled={busy}
          >
            Excluir
          </button>
          {feedback && <span className="save-status">{feedback}</span>}
        </div>
      </td>
    </tr>
  )
}
