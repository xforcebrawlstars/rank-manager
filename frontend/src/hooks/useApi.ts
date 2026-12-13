import {
  useCallback,
  useEffect,
  useState,
  type Dispatch,
  type SetStateAction
} from 'react'

export interface ApiState<T> {
  data: T | null
  loading: boolean
  error: string | null
  reload: () => void
  setData: Dispatch<SetStateAction<T | null>>
}

/**
 * Carrega dados de forma declarativa, com estados de loading/erro e reload.
 * Passe em `deps` tudo que o loader usa (ex.: id da temporada e token).
 */
export function useApi<T>(loader: () => Promise<T>, deps: readonly unknown[]): ApiState<T> {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  const reload = useCallback(() => setVersion(current => current + 1), [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    loader()
      .then(result => {
        if (active) setData(result)
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'Não foi possível carregar os dados.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
    // O loader é recriado a cada render; as dependências reais são informadas pelo chamador.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version])

  return { data, loading, error, reload, setData }
}
