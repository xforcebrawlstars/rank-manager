import type { SocialPlatform } from '../api/types'

export interface SocialPlatformMeta {
  value: SocialPlatform
  label: string
  icon: string
  color: string
}

export const SOCIAL_PLATFORMS: SocialPlatformMeta[] = [
  { value: 'tiktok', label: 'TikTok', icon: 'fa-brands fa-tiktok', color: '#22d3ee' },
  { value: 'instagram', label: 'Instagram', icon: 'fa-brands fa-instagram', color: '#f472b6' },
  { value: 'youtube', label: 'YouTube', icon: 'fa-brands fa-youtube', color: '#fb7185' }
]

export function getSocialPlatformMeta(platform: string): SocialPlatformMeta {
  return (
    SOCIAL_PLATFORMS.find(item => item.value === platform) ?? {
      value: 'instagram',
      label: platform,
      icon: 'fa-solid fa-link',
      color: '#8b5cf6'
    }
  )
}

export function normalizeUsername(value: string | null | undefined): string {
  if (!value) return ''

  let username = value.trim()
  while (username.startsWith('@')) {
    username = username.slice(1).trimStart()
  }

  return username.replace(/\s+/g, '')
}

export function buildSocialUrl(platform: string, rawUsername: string | null | undefined): string {
  const username = normalizeUsername(rawUsername)
  if (!username) return ''

  switch (platform) {
    case 'tiktok':
      return `https://www.tiktok.com/@${username}`
    case 'instagram':
      return `https://www.instagram.com/${username}/`
    case 'youtube':
      return `https://www.youtube.com/@${username}`
    default:
      return ''
  }
}

export function formatUsername(username: string): string {
  return `@${normalizeUsername(username)}`
}
