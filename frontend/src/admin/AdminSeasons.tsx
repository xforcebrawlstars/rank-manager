import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../api/client'
import type { SeasonDto } from '../api/types'
import { Alert, EmptyState, LoadingState } from '../components/States'
import { formatDate } from '../lib/format'

export function AdminSeasons({ token }: { token: string }) {
  const [seasons, setSeasons] = useState<SeasonDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [busy, setBusy] = useState(false)

  async function load(showSpinner = true) {
    if (showSpinner) setLoading(true)

    try {
      setSeasons(await api.seasons.list())
      setError(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao carregar temporadas.')
    } finally {
      if (showSpinner) setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const nextNumber = seasons.reduce((max, season) => Math.max(max, season.number), 0) + 1

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setSuccess(null)

    try {
      const created = await api.seasons.create(newName.trim() || null, token)
      setNewName('')
      setSuccess(`Temporada ${created.number} criada com sequência automática.`)
      await load(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao criar temporada.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <h2>Temporadas</h2>
          <p className="section-subtitle">
            A numeração é automática e sequencial (1, 2, 3…). O nome é opcional.
          </p>
        </div>
      </div>

      {error && <Alert kind="error">{error}</Alert>}
      {success && <Alert kind="success">{success}</Alert>}

      <form className="inline-form" onSubmit={handleCreate}>
        <label className="field grow">
          <span>Nome da temporada (opcional)</span>
          <input
            value={newName}
            onChange={event => setNewName(event.target.value)}
            maxLength={80}
            placeholder={`Temporada ${nextNumber}`}
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          Criar temporada {nextNumber}
        </button>
      </form>

      {loading ? (
        <LoadingState label="Carregando temporadas…" />
      ) : seasons.length === 0 ? (
        <EmptyState
          title="Nenhuma temporada criada"
          description="A primeira temporada será criada como Temporada 1."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Nº</th>
                <th scope="col">Nome</th>
                <th scope="col" className="num">Membros pontuados</th>
                <th scope="col">Criada em</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {seasons.map(season => (
                <SeasonRow key={season.id} season={season} token={token} onChanged={() => load(false)} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function SeasonRow({
  season,
  token,
  onChanged
}: {
  season: SeasonDto
  token: string
  onChanged: () => Promise<void>
}) {
  const [name, setName] = useState(season.name)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  useEffect(() => {
    setName(season.name)
  }, [season.name])

  const changed = name.trim() !== season.name

  async function save() {
    setBusy(true)
    setError(null)
    setFeedback(null)

    try {
      await api.seasons.update(season.id, name.trim(), token)
      setFeedback('Salvo')
      await onChanged()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao salvar.')
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (
      !window.confirm(
        `Excluir a ${season.name}? Todas as pontuações dessa temporada também serão apagadas.`
      )
    ) {
      return
    }

    setBusy(true)
    setError(null)

    try {
      await api.seasons.remove(season.id, token)
      await onChanged()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao excluir.')
      setBusy(false)
    }
  }

  return (
    <tr>
      <td className="cell-primary" data-label="">
        <span className="season-number">T{season.number}</span>
      </td>
      <td data-label="Nome">
        <input
          className="inline-input"
          value={name}
          onChange={event => setName(event.target.value)}
          maxLength={80}
          aria-label={`Nome da temporada ${season.number}`}
        />
        {error && <span className="row-error">{error}</span>}
      </td>
      <td className="num" data-label="Membros pontuados">{season.scoredMembers}</td>
      <td className="muted" data-label="Criada em">{formatDate(season.createdAt)}</td>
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
