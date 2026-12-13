interface Tier {
  min: number
  name: string
}

/** Mesma tabela do backend (RankCalculator). Mantida aqui para pré-visualização no admin. */
export const TIER_TABLE: readonly Tier[] = [
  { min: 0, name: 'Bronze I' },
  { min: 250, name: 'Bronze II' },
  { min: 500, name: 'Bronze III' },
  { min: 750, name: 'Prata I' },
  { min: 1000, name: 'Prata II' },
  { min: 1250, name: 'Prata III' },
  { min: 1500, name: 'Ouro I' },
  { min: 2000, name: 'Ouro II' },
  { min: 2500, name: 'Ouro III' },
  { min: 3000, name: 'Diamante I' },
  { min: 3500, name: 'Diamante II' },
  { min: 4000, name: 'Diamante III' },
  { min: 4500, name: 'Mítico I' },
  { min: 5000, name: 'Mítico II' },
  { min: 5500, name: 'Mítico III' },
  { min: 6000, name: 'Lendário I' },
  { min: 6750, name: 'Lendário II' },
  { min: 7500, name: 'Lendário III' },
  { min: 8250, name: 'Mestre I' },
  { min: 9250, name: 'Mestre II' },
  { min: 10250, name: 'Mestre III' },
  { min: 11250, name: 'PRO' }
]

export function patenteFor(points: number): string {
  const normalized = Math.max(0, points)
  let current = TIER_TABLE[0].name

  for (const tier of TIER_TABLE) {
    if (normalized >= tier.min) current = tier.name
    else break
  }

  return current
}

export function tierFamily(patente: string): string {
  const family = patente
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(' ')[0]
    .toLowerCase()

  return family === 'pro' ? 'pro' : family
}

export function tierClass(patente: string | null | undefined): string {
  return patente ? `tier-${tierFamily(patente)}` : 'tier-none'
}
