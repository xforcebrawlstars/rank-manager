import type {
  ClubDto,
  ClubRankingDto,
  EvolutionRankingDto,
  FooterSocialLinkDto,
  LoginResponse,
  MemberDetailDto,
  MemberDto,
  OverallRankingEntryDto,
  ScoreDto,
  SeasonDto,
  SeasonRankingDto,
  SocialPlatform,
  TierDistributionDto
} from './types'

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') ?? ''

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const headers = new Headers(init.headers)

  if (init.body !== undefined) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${API_BASE}${path}`, { ...init, headers })

  if (!response.ok) {
    let message = `Erro ${response.status} ao chamar a API.`

    try {
      const payload = (await response.json()) as { message?: string; title?: string }
      message = payload.message ?? payload.title ?? message
    } catch {
      // Resposta sem corpo JSON.
    }

    throw new ApiError(response.status, message)
  }

  if (response.status === 204) return undefined as T

  return (await response.json()) as T
}

function body(value: unknown): RequestInit {
  return { body: JSON.stringify(value) }
}

function seasonQuery(seasonId?: string | null): string {
  return seasonId ? `?seasonId=${encodeURIComponent(seasonId)}` : ''
}

export const api = {
  login: (username: string, password: string) =>
    request<LoginResponse>('/api/auth/login', {
      method: 'POST',
      ...body({ username, password })
    }),

  clubs: {
    list: () => request<ClubDto[]>('/api/clubs'),
    create: (name: string, color: string | null, token: string) =>
      request<ClubDto>('/api/clubs', { method: 'POST', ...body({ name, color }) }, token),
    update: (id: string, name: string, color: string | null, token: string) =>
      request<ClubDto>(`/api/clubs/${id}`, { method: 'PUT', ...body({ name, color }) }, token),
    remove: (id: string, token: string) =>
      request<void>(`/api/clubs/${id}`, { method: 'DELETE' }, token)
  },

  members: {
    list: (params?: { clubId?: string; search?: string }) => {
      const query = new URLSearchParams()
      if (params?.clubId) query.set('clubId', params.clubId)
      if (params?.search) query.set('search', params.search)
      const suffix = query.toString()

      return request<MemberDto[]>(`/api/members${suffix ? `?${suffix}` : ''}`)
    },
    get: (id: string) => request<MemberDetailDto>(`/api/members/${id}`),
    create: (name: string, clubId: string, token: string) =>
      request<MemberDto>('/api/members', { method: 'POST', ...body({ name, clubId }) }, token),
    update: (id: string, name: string, clubId: string, token: string) =>
      request<MemberDto>(`/api/members/${id}`, { method: 'PUT', ...body({ name, clubId }) }, token),
    remove: (id: string, token: string) =>
      request<void>(`/api/members/${id}`, { method: 'DELETE' }, token)
  },

  seasons: {
    list: () => request<SeasonDto[]>('/api/seasons'),
    create: (name: string | null, token: string) =>
      request<SeasonDto>('/api/seasons', { method: 'POST', ...body({ name }) }, token),
    update: (id: string, name: string, token: string) =>
      request<SeasonDto>(`/api/seasons/${id}`, { method: 'PUT', ...body({ name }) }, token),
    remove: (id: string, token: string) =>
      request<void>(`/api/seasons/${id}`, { method: 'DELETE' }, token)
  },

  scores: {
    bySeason: (seasonId: string) =>
      request<ScoreDto[]>(`/api/seasons/${seasonId}/scores`),
    upsert: (seasonId: string, memberId: string, points: number, clubId: string, token: string) =>
      request<ScoreDto>(
        `/api/seasons/${seasonId}/scores/${memberId}`,
        { method: 'PUT', ...body({ points, clubId }) },
        token
      ),
    remove: (id: string, token: string) =>
      request<void>(`/api/scores/${id}`, { method: 'DELETE' }, token)
  },

  rankings: {
    season: (seasonId: string) =>
      request<SeasonRankingDto>(`/api/rankings/season/${seasonId}`),
    overall: () => request<OverallRankingEntryDto[]>('/api/rankings/overall'),
    clubs: (seasonId?: string | null) =>
      request<ClubRankingDto>(`/api/rankings/clubs${seasonQuery(seasonId)}`),
    evolution: (params?: { baseSeasonId?: string | null; comparedSeasonId?: string | null }) => {
      const query = new URLSearchParams()
      if (params?.baseSeasonId) query.set('baseSeasonId', params.baseSeasonId)
      if (params?.comparedSeasonId) query.set('comparedSeasonId', params.comparedSeasonId)
      const suffix = query.toString()

      return request<EvolutionRankingDto>(`/api/rankings/evolution${suffix ? `?${suffix}` : ''}`)
    },
    tiers: (seasonId?: string | null) =>
      request<TierDistributionDto>(`/api/rankings/tiers${seasonQuery(seasonId)}`)
  },

  socialLinks: {
    list: () => request<FooterSocialLinkDto[]>('/api/footer-social-links'),
    listAll: (token: string) =>
      request<FooterSocialLinkDto[]>('/api/footer-social-links/admin', {}, token),
    create: (
      input: { platform: SocialPlatform; username: string; displayOrder: number | null; isActive?: boolean },
      token: string
    ) =>
      request<FooterSocialLinkDto>(
        '/api/footer-social-links',
        { method: 'POST', ...body(input) },
        token
      ),
    update: (
      id: string,
      input: { platform: SocialPlatform; username: string; displayOrder: number | null; isActive: boolean },
      token: string
    ) =>
      request<FooterSocialLinkDto>(
        `/api/footer-social-links/${id}`,
        { method: 'PUT', ...body(input) },
        token
      ),
    setActive: (id: string, isActive: boolean, token: string) =>
      request<FooterSocialLinkDto>(
        `/api/footer-social-links/${id}/active`,
        { method: 'PATCH', ...body({ isActive }) },
        token
      ),
    reorder: (items: Array<{ id: string; displayOrder: number }>, token: string) =>
      request<FooterSocialLinkDto[]>(
        '/api/footer-social-links/reorder',
        { method: 'PUT', ...body({ items }) },
        token
      ),
    remove: (id: string, token: string) =>
      request<void>(`/api/footer-social-links/${id}`, { method: 'DELETE' }, token)
  }
}
