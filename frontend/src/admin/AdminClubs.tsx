import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { api } from '../api/client'
import type { ClubDto } from '../api/types'
import { Alert, EmptyState, LoadingState } from '../components/States'
import {
  CLUB_COLOR_PRESETS,
  DEFAULT_CLUB_COLOR,
  contrastForeground,
  normalizeClubColor
} from '../lib/clubColor'
import { formatPoints } from '../lib/format'

function ClubColorPicker({
  value,
  onChange,
  label
}: {
  value: string
  onChange: (value: string) => void
  label: string
}) {
  const normalized = normalizeClubColor(value) ?? DEFAULT_CLUB_COLOR

  return (
    <div className="color-picker">
      <div className="color-picker-main">
        <input
          type="color"
          className="color-input"
          value={normalized}
          onChange={event => onChange(event.target.value)}
          aria-label={label}
          title={label}
        />
        <span className="color-picker-value">{normalized.toUpperCase()}</span>
      </div>

      <div className="color-swatches" role="group" aria-label={`${label}: sugestões`}>
        {CLUB_COLOR_PRESETS.map(preset => {
          const selected = normalized === preset.value
          const swatchStyle = {
            '--swatch': preset.value,
            '--swatch-fg': contrastForeground(preset.value)
          } as CSSProperties

          return (
            <button
              key={preset.value}
              type="button"
              className={`color-swatch${selected ? ' is-selected' : ''}`}
              style={swatchStyle}
              onClick={() => onChange(preset.value)}
              aria-label={`Usar cor ${preset.label}`}
              aria-pressed={selected}
              title={preset.label}
            >
              <i className="fa-solid fa-check" aria-hidden="true" />
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function AdminClubs({ token }: { token: string }) {
  const [clubs, setClubs] = useState<ClubDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(DEFAULT_CLUB_COLOR)
  const [busy, setBusy] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [editingColor, setEditingColor] = useState(DEFAULT_CLUB_COLOR)

  async function load(showSpinner = true) {
    if (showSpinner) setLoading(true)
    try {
      setClubs(await api.clubs.list())
      setError(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao carregar clubes.')
    } finally {
      if (showSpinner) setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!newName.trim()) return

    setBusy(true)
    setError(null)
    setSuccess(null)

    try {
      await api.clubs.create(newName.trim(), newColor, token)
      setNewName('')
      setNewColor(DEFAULT_CLUB_COLOR)
      setSuccess('Clube criado com sucesso.')
      await load(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao criar clube.')
    } finally {
      setBusy(false)
    }
  }

  function startEditing(club: ClubDto) {
    setEditingId(club.id)
    setEditingName(club.name)
    setEditingColor(normalizeClubColor(club.color) ?? DEFAULT_CLUB_COLOR)
    setError(null)
    setSuccess(null)
  }

  async function saveEditing(clubId: string) {
    if (!editingName.trim()) return

    setBusy(true)
    setError(null)
    setSuccess(null)

    try {
      await api.clubs.update(clubId, editingName.trim(), editingColor, token)
      setEditingId(null)
      setSuccess('Clube atualizado.')
      await load(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao atualizar clube.')
    } finally {
      setBusy(false)
    }
  }

  async function removeClub(club: ClubDto) {
    if (!window.confirm(`Excluir o clube "${club.name}"? Esta ação não pode ser desfeita.`)) return

    setBusy(true)
    setError(null)
    setSuccess(null)

    try {
      await api.clubs.remove(club.id, token)
      setSuccess('Clube excluído.')
      await load(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao excluir clube.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <h2>Clubes</h2>
          <p className="section-subtitle">
            Cadastre, renomeie e escolha a cor de cada clube. A cor aparece no círculo de iniciais dos membros.
          </p>
        </div>
      </div>

      {error && <Alert kind="error">{error}</Alert>}
      {success && <Alert kind="success">{success}</Alert>}

      <form className="inline-form" onSubmit={handleCreate}>
        <label className="field grow">
          <span>Novo clube</span>
          <input
            value={newName}
            onChange={event => setNewName(event.target.value)}
            maxLength={100}
            required
            placeholder="Ex.: Leões da Arena"
          />
        </label>

        <div className="field color-field">
          <span>Cor do clube</span>
          <ClubColorPicker
            value={newColor}
            onChange={setNewColor}
            label="Cor do novo clube"
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={busy || !newName.trim()}>
          Adicionar clube
        </button>
      </form>

      {loading ? (
        <LoadingState label="Carregando clubes…" />
      ) : clubs.length === 0 ? (
        <EmptyState title="Nenhum clube cadastrado" description="Adicione o primeiro clube no formulário acima." />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Clube</th>
                <th scope="col" className="num">Membros atuais</th>
                <th scope="col" className="num">Pontos</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {clubs.map(club => {
                const clubColor = normalizeClubColor(club.color)

                return (
                  <tr key={club.id}>
                    <td className="cell-primary club-edit-cell" data-label="">
                      {editingId === club.id ? (
                        <div className="club-edit-form">
                          <label className="field">
                            <span>Nome do clube</span>
                            <input
                              className="inline-input"
                              value={editingName}
                              onChange={event => setEditingName(event.target.value)}
                              maxLength={100}
                              autoFocus
                              aria-label={`Nome do clube ${club.name}`}
                            />
                          </label>

                          <div className="field color-field edit-color-field">
                            <span>Cor do clube</span>
                            <ClubColorPicker
                              value={editingColor}
                              onChange={setEditingColor}
                              label={`Cor do clube ${club.name}`}
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="club-name-cell">
                          <span
                            className={`club-color-dot${clubColor ? '' : ' is-default'}`}
                            style={clubColor ? { background: clubColor } : undefined}
                            aria-hidden="true"
                          />
                          <div>
                            <strong>{club.name}</strong>
                            <span className="club-color-caption">
                              {clubColor ? `Cor ${clubColor.toUpperCase()}` : 'Cor padrão'}
                            </span>
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="num" data-label="Membros atuais">{club.memberCount}</td>
                    <td className="num" data-label="Pontos">{formatPoints(club.totalPoints)}</td>
                    <td className="cell-actions" data-label="">
                      <div className="row-actions">
                        {editingId === club.id ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary btn-xs"
                              onClick={() => void saveEditing(club.id)}
                              disabled={busy || !editingName.trim()}
                            >
                              Salvar
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              onClick={() => setEditingId(null)}
                              disabled={busy}
                            >
                              Cancelar
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              onClick={() => startEditing(club)}
                              disabled={busy}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-xs"
                              onClick={() => void removeClub(club)}
                              disabled={busy}
                            >
                              Excluir
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
