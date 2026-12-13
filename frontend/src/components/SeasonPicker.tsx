import type { SeasonDto } from '../api/types'

export function SeasonPicker({
  seasons,
  value,
  onChange,
  includeAll = false
}: {
  seasons: SeasonDto[]
  value: string | null
  onChange: (seasonId: string | null) => void
  includeAll?: boolean
}) {
  if (seasons.length === 0) return null

  return (
    <div className="season-picker" role="group" aria-label="Filtro de temporada">
      {includeAll && (
        <button
          type="button"
          className={`chip${value === null ? ' active' : ''}`}
          onClick={() => onChange(null)}
        >
          Acumulado
        </button>
      )}

      {seasons.map(season => (
        <button
          key={season.id}
          type="button"
          className={`chip${value === season.id ? ' active' : ''}`}
          onClick={() => onChange(season.id)}
          title={season.name}
        >
          <span className="chip-number">T{season.number}</span>
          <span className="chip-name">{season.name}</span>
        </button>
      ))}
    </div>
  )
}
