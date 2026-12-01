import { useEffect, useState } from 'react'

export type DirectoryServer = {
  id: string
  name: string
  description: string
  category: string
  tags: string[]
  players: number
  maxPlayers: number
  rating: number
  reviews: number
  verified: boolean
  featured: boolean
  image: string
  address: string
  updated: string
  online: boolean
  country: string
  gametype: string
  mapname: string
  joinUrl: string
  locale: string
}

type FiveMListResponse = {
  servers?: Array<{
    id: string
    name: string
    online: boolean
    players: number
    maxPlayers: number
    country?: string
    locale?: string
    gametype?: string | null
    mapname?: string | null
    tags?: string[]
    connect?: { endpoint?: string | null; joinUrl?: string }
    iconUrl?: string
  }>
  data?: { updatedAt?: string }
  error?: string
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()

function inferCategory(gametype: string, tags: string[]) {
  const text = (gametype + ' ' + tags.join(' ')).toLowerCase()
  if (text.includes('serious')) return 'Serious RP'
  if (text.includes('casual')) return 'Casual RP'
  if (text.includes('roleplay') || text.includes('role play') || text.includes(' rp')) return 'Semi Serious'
  return 'Open World'
}

export function usePublicServers() {
  const [servers, setServers] = useState<DirectoryServer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatedAt, setUpdatedAt] = useState('')

  useEffect(() => {
    let active = true
    const load = async () => {
      if (!supabaseUrl) {
        setError('Supabase URL is not configured')
        setLoading(false)
        return
      }
      setLoading(true)
      setError('')
      try {
        const response = await fetch(`${supabaseUrl}/functions/v1/fivem-directory?country=TH&limit=50&offset=0`)
        const payload = await response.json() as FiveMListResponse
        if (!response.ok) throw new Error(payload.error || `HTTP ${response.status}`)
        if (!active) return
        setUpdatedAt(payload.data?.updatedAt || '')
        setServers((payload.servers || []).map(server => {
          const tags = server.tags || []
          const gametype = server.gametype || ''
          return {
            id: server.id,
            name: server.name,
            description: [gametype, server.mapname].filter(Boolean).join(' • ') || 'เซิร์ฟเวอร์ FiveM จากรายการสาธารณะ Cfx.re',
            category: inferCategory(gametype, tags),
            tags,
            players: server.players || 0,
            maxPlayers: server.maxPlayers || 0,
            rating: 0,
            reviews: 0,
            verified: false,
            featured: false,
            image: server.iconUrl || '',
            address: server.connect?.endpoint || '',
            updated: payload.data?.updatedAt || '',
            online: server.online,
            country: server.country || 'TH',
            gametype,
            mapname: server.mapname || '',
            joinUrl: server.connect?.joinUrl || `https://cfx.re/join/${server.id}`,
            locale: server.locale || '',
          }
        }))
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'โหลดรายการเซิร์ฟเวอร์ไม่สำเร็จ')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [])

  return { servers, loading, error, updatedAt }
}
