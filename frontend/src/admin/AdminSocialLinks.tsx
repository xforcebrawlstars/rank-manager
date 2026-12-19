import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { api } from '../api/client'
import type { FooterSocialLinkDto, SocialPlatform } from '../api/types'
import { Alert, EmptyState, LoadingState } from '../components/States'
import {
  SOCIAL_PLATFORMS,
  buildSocialUrl,
  formatUsername,
  getSocialPlatformMeta,
  normalizeUsername
} from '../lib/socialLinks'

export function AdminSocialLinks({ token }: { token: string }) {
  const [links, setLinks] = useState<FooterSocialLinkDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const [newPlatform, setNewPlatform] = useState<SocialPlatform>('instagram')
  const [newUsername, setNewUsername] = useState('')
  const [newOrder, setNewOrder] = useState('')

  async function load(showSpinner = true) {
    if (showSpinner) setLoading(true)

    try {
      setLinks(await api.socialLinks.listAll(token))
      setError(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao carregar redes sociais.')
    } finally {
      if (showSpinner) setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const nextOrder = links.reduce((max, link) => Math.max(max, link.displayOrder), -1) + 1
  const previewUrl = buildSocialUrl(newPlatform, newUsername)
  const previewMeta = getSocialPlatformMeta(newPlatform)
  const normalizedNewUsername = normalizeUsername(newUsername)

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!normalizedNewUsername) {
      setError('Informe o nome de usuário.')
      return
    }

    const parsedOrder = newOrder.trim() === '' ? null : Number(newOrder)
    if (parsedOrder !== null && (!Number.isInteger(parsedOrder) || parsedOrder < 0)) {
      setError('A ordem deve ser um número inteiro zero ou positivo.')
      return
    }

    setBusy(true)
    setError(null)
    setSuccess(null)

    try {
      const created = await api.socialLinks.create(
        {
          platform: newPlatform,
          username: newUsername,
          displayOrder: parsedOrder,
          isActive: true
        },
        token
      )
      setNewUsername('')
      setNewOrder('')
      setSuccess(
        `${getSocialPlatformMeta(created.platform).label} ${formatUsername(created.username)} adicionado ao footer.`
      )
      await load(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao adicionar rede social.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <h2>Redes Sociais do Footer</h2>
          <p className="section-subtitle">
            Cadastre quantas contas quiser de TikTok, Instagram e YouTube. A URL oficial é montada
            automaticamente a partir do nome de usuário e exibida no footer das páginas públicas.
          </p>
        </div>
      </div>

      {error && <Alert kind="error">{error}</Alert>}
      {success && <Alert kind="success">{success}</Alert>}

      <form className="inline-form social-form" onSubmit={handleCreate}>
        <label className="field social-platform-field">
          <span>Plataforma</span>
          <select
            value={newPlatform}
            onChange={event => setNewPlatform(event.target.value as SocialPlatform)}
          >
            {SOCIAL_PLATFORMS.map(platform => (
              <option key={platform.value} value={platform.value}>
                {platform.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field grow">
          <span>Nome de usuário</span>
          <input
            value={newUsername}
            onChange={event => setNewUsername(event.target.value)}
            maxLength={100}
            required
            placeholder="@usuario"
            autoComplete="off"
          />
        </label>

        <label className="field social-order-field">
          <span>Ordem (opcional)</span>
          <input
            type="number"
            min={0}
            step={1}
            value={newOrder}
            onChange={event => setNewOrder(event.target.value)}
            placeholder={`${nextOrder}`}
          />
        </label>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={busy || !normalizedNewUsername}
        >
          Adicionar conta
        </button>

        <div className="social-preview" aria-live="polite">
          <span className="social-preview-label">Prévia da URL</span>
          <span className="social-preview-value">
            <i
              className={previewMeta.icon}
              style={{ '--social-color': previewMeta.color } as CSSProperties}
              aria-hidden="true"
            />
            {previewUrl ? (
              <code>{previewUrl}</code>
            ) : (
              <span className="muted">Digite o usuário para ver a URL gerada.</span>
            )}
          </span>
        </div>
      </form>

      {loading ? (
        <LoadingState label="Carregando redes sociais…" />
      ) : links.length === 0 ? (
        <EmptyState
          title="Nenhuma rede social cadastrada"
          description="Adicione a primeira conta no formulário acima para exibi-la no footer."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table social-links-table">
            <thead>
              <tr>
                <th scope="col">Rede</th>
                <th scope="col">Nome de usuário</th>
                <th scope="col">Ordem</th>
                <th scope="col">Status</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {links.map(link => (
                <SocialLinkRow
                  key={link.id}
                  link={link}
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

function SocialLinkRow({
  link,
  token,
  onChanged
}: {
  link: FooterSocialLinkDto
  token: string
  onChanged: () => Promise<void>
}) {
  const [platform, setPlatform] = useState<SocialPlatform>(link.platform)
  const [username, setUsername] = useState(link.username)
  const [order, setOrder] = useState(String(link.displayOrder))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setPlatform(link.platform)
    setUsername(link.username)
    setOrder(String(link.displayOrder))
  }, [link.platform, link.username, link.displayOrder])

  const normalizedUsername = normalizeUsername(username)
  const parsedOrder = order.trim() === '' ? link.displayOrder : Number(order)
  const orderValid = Number.isInteger(parsedOrder) && parsedOrder >= 0
  const changed =
    platform !== link.platform ||
    normalizedUsername !== link.username ||
    parsedOrder !== link.displayOrder

  const previewUrl = buildSocialUrl(platform, username)
  const rowMeta = getSocialPlatformMeta(link.platform)

  async function save() {
    if (!normalizedUsername || !orderValid) return

    setBusy(true)
    setError(null)

    try {
      await api.socialLinks.update(
        link.id,
        {
          platform,
          username,
          displayOrder: parsedOrder,
          isActive: link.isActive
        },
        token
      )
      await onChanged()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao salvar rede social.')
    } finally {
      setBusy(false)
    }
  }

  async function toggleActive() {
    setBusy(true)
    setError(null)

    try {
      await api.socialLinks.setActive(link.id, !link.isActive, token)
      await onChanged()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao alterar status.')
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (
      !window.confirm(
        `Excluir a conta ${formatUsername(link.username)} (${rowMeta.label}) do footer?`
      )
    ) {
      return
    }

    setBusy(true)
    setError(null)

    try {
      await api.socialLinks.remove(link.id, token)
      await onChanged()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erro ao excluir rede social.')
      setBusy(false)
    }
  }

  return (
    <tr>
      <td data-label="Rede">
        <div className="social-platform-cell">
          <i
            className={getSocialPlatformMeta(platform).icon}
            style={{ '--social-color': getSocialPlatformMeta(platform).color } as CSSProperties}
            aria-hidden="true"
          />
          <select
            value={platform}
            onChange={event => setPlatform(event.target.value as SocialPlatform)}
            aria-label={`Plataforma de ${formatUsername(link.username)}`}
          >
            {SOCIAL_PLATFORMS.map(item => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </td>
      <td data-label="Nome de usuário">
        <div className="social-username-cell">
          <input
            className="inline-input"
            value={username}
            onChange={event => setUsername(event.target.value)}
            maxLength={100}
            aria-label={`Nome de usuário de ${formatUsername(link.username)}`}
          />
          <span className="social-row-url">{previewUrl || 'Informe o usuário'}</span>
        </div>
      </td>
      <td data-label="Ordem">
        <input
          className="inline-input social-order-input"
          type="number"
          min={0}
          step={1}
          value={order}
          onChange={event => setOrder(event.target.value)}
          aria-label={`Ordem de ${formatUsername(link.username)}`}
        />
      </td>
      <td data-label="Status">
        <span className={`social-status${link.isActive ? ' is-active' : ' is-inactive'}`}>
          {link.isActive ? 'Ativo' : 'Inativo'}
        </span>
      </td>
      <td className="cell-actions" data-label="Ações">
        <div className="row-actions">
          <button
            type="button"
            className="btn btn-primary btn-xs"
            onClick={() => void save()}
            disabled={busy || !changed || !normalizedUsername || !orderValid}
          >
            Salvar
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={() => void toggleActive()}
            disabled={busy}
          >
            {link.isActive ? 'Desativar' : 'Ativar'}
          </button>
          <button
            type="button"
            className="btn btn-danger btn-xs"
            onClick={() => void remove()}
            disabled={busy}
          >
            Excluir
          </button>
        </div>
        {error && <span className="row-error">{error}</span>}
      </td>
    </tr>
  )
}
