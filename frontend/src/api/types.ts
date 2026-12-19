export interface LoginResponse {
  token: string
  username: string
  expiresAt: string
}

export interface ClubDto {
  id: string
  name: string
  memberCount: number
  totalPoints: number
  color: string | null
}

export interface MemberDto {
  id: string
  name: string
  currentClubId: string
  currentClubName: string
  createdAt: string
  seasonsPlayed: number
  totalPoints: number
  lastSeasonPoints: number | null
  lastPatente: string | null
  currentClubColor: string | null
}

export interface MemberHistoryEntryDto {
  seasonId: string
  seasonNumber: number
  seasonName: string
  clubId: string
  clubName: string
  points: number
  patente: string
  previousPoints: number | null
  deltaPoints: number | null
  pointsTrend: string | null
  previousPatente: string | null
  tierChange: string | null
}

export interface MemberDetailDto {
  member: MemberDto
  history: MemberHistoryEntryDto[]
}

export interface SeasonDto {
  id: string
  number: number
  name: string
  createdAt: string
  scoredMembers: number
}

export interface ScoreDto {
  id: string
  memberId: string
  memberName: string
  seasonId: string
  clubId: string
  clubName: string
  points: number
  patente: string
}

export interface SeasonRankingEntryDto {
  position: number
  memberId: string
  memberName: string
  clubId: string
  clubName: string
  points: number
  patente: string
  previousPoints: number | null
  deltaPoints: number | null
  pointsTrend: string | null
  previousPatente: string | null
  tierChange: string | null
  clubColor: string | null
}

export interface SeasonRankingDto {
  season: SeasonDto
  ranking: SeasonRankingEntryDto[]
  totalMembers: number
  totalPoints: number
  averagePoints: number
  averageRankName: string
  /** Compatibilidade defensiva com respostas antigas da API. */
  averagePatente?: string
}

export interface OverallRankingEntryDto {
  position: number
  memberId: string
  memberName: string
  currentClubId: string | null
  currentClubName: string | null
  totalPoints: number
  seasonsPlayed: number
  averagePoints: number
  bestSeasonPoints: number
  bestSeasonName: string
  lastSeasonPoints: number
  currentPatente: string | null
  currentClubColor: string | null
}

export interface ClubRankingEntryDto {
  position: number
  clubId: string
  clubName: string
  totalPoints: number
  /** Participações pontuadas: membros na temporada ou lançamentos somados no acumulado. */
  scoredParticipations: number
  averagePoints: number
  rankName: string
  clubColor: string | null
  /** Compatibilidade defensiva com respostas antigas da API. */
  scoredMembersCount?: number
  scoredMembers?: number
  patente?: string
}

export interface ClubRankingDto {
  seasonId: string | null
  season: SeasonDto | null
  ranking: ClubRankingEntryDto[]
  totalPoints: number
  /** Total de participações pontuadas consideradas no cálculo da média. */
  totalParticipations: number
  averagePoints: number
  averageRankName: string
  /** Compatibilidade defensiva com respostas antigas da API. */
  totalMembers?: number
  averagePatente?: string
}

export interface EvolutionEntryDto {
  position: number
  memberId: string
  memberName: string
  clubId: string
  clubName: string
  seasonId: string
  seasonNumber: number
  points: number
  patente: string
  previousPoints: number
  previousPatente: string
  deltaPoints: number
  pointsTrend: string
  tierChange: string
  clubColor: string | null
}

export interface EvolutionRankingDto {
  season: SeasonDto | null
  previousSeason: SeasonDto | null
  ranking: EvolutionEntryDto[]
}

export interface TierCountDto {
  patente: string
  level: number
  count: number
}

export interface TierDistributionDto {
  season: SeasonDto | null
  tiers: TierCountDto[]
}

export type SocialPlatform = 'tiktok' | 'instagram' | 'youtube'

export interface FooterSocialLinkDto {
  id: string
  platform: SocialPlatform
  username: string
  url: string
  displayOrder: number
  isActive: boolean
}
