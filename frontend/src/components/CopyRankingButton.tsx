import { useEffect, useRef, useState } from 'react'
import { formatPoints } from '../lib/format'

interface RankingEntry {
  memberName: string
  points: number
}

type CopyStatus = 'idle' | 'copied' | 'error'

async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Segue para o fallback quando a API moderna é bloqueada pelo navegador.
    }
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.readOnly = true
  textarea.setAttribute('aria-hidden', 'true')
  textarea.style.position = 'fixed'
  textarea.style.top = '0'
  textarea.style.left = '-9999px'

  try {
    document.body.appendChild(textarea)
    textarea.select()
    textarea.setSelectionRange(0, textarea.value.length)
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    textarea.remove()
  }
}

export function CopyRankingButton({ entries }: { entries: RankingEntry[] }) {
  const [status, setStatus] = useState<CopyStatus>('idle')
  const resetTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current)
    }
  }, [])

  const disabled = entries.length === 0

  async function handleCopy() {
    if (entries.length === 0) return

    const text = [...entries]
      .sort((left, right) => right.points - left.points)
      .map(
        (entry, index) =>
          `${index + 1}° ${entry.memberName} finalizou com ${formatPoints(entry.points)} pontos`
      )
      .join('\n')

    const copied = await copyToClipboard(text)

    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current)
    setStatus(copied ? 'copied' : 'error')
    resetTimer.current = window.setTimeout(() => setStatus('idle'), 2000)
  }

  const icon = status === 'copied' ? 'fa-check' : status === 'error' ? 'fa-triangle-exclamation' : 'fa-copy'
  const label = status === 'copied' ? 'Copiado!' : status === 'error' ? 'Falha ao copiar' : 'Copiar Lista'

  return (
    <>
      <button
        type="button"
        className={`btn btn-ghost btn-sm copy-ranking${status === 'copied' ? ' copied' : ''}${
          status === 'error' ? ' error' : ''
        }`}
        onClick={() => void handleCopy()}
        disabled={disabled}
        title={disabled ? 'Nenhum membro pontuado nesta temporada' : 'Copiar o ranking da temporada em texto'}
      >
        <i className={`fa-solid ${icon}`} aria-hidden="true" />
        {label}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {status === 'copied'
          ? 'Ranking copiado para a área de transferência.'
          : status === 'error'
            ? 'Não foi possível copiar o ranking.'
            : ''}
      </span>
    </>
  )
}
