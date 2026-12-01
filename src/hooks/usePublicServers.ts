import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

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
  logo: string
  discordUrl: string
  websiteUrl: string
}

type FiveMServer = {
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
  iconUrl?: string
  connect?: { endpoint?: string | null; joinUrl?: string }
}

type FiveMListResponse = {
  servers?: FiveMServer[]
  total?: number
  offset?: number
  limit?: number
  data?: { updatedAt?: string }
  error?: string
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const PAGE_SIZE = 50

function inferCategory(gametype: string, tags: string[]) {
  const text = (gametype + ' ' + tags.join(' ')).toLowerCase()
  if (text.includes('serious')) return 'Serious RP'
  if (text.includes('casual')) return 'Casual RP'
  if (text.includes('roleplay') || text.includes('role play') || text.includes(' rp')) return 'Semi Serious'
  return 'Open World'
}

function mapServer(server: FiveMServer, updatedAt: string): DirectoryServer {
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
    image: '',
    logo: server.iconUrl || '',
    discordUrl: '',
    websiteUrl: '',
    address: server.connect?.endpoint || '',
    updated: updatedAt,
    online: server.online,
    country: server.country || 'TH',
    gametype,
    mapname: server.mapname || '',
    joinUrl: server.connect?.joinUrl || `https://cfx.re/join/${server.id}`,
    locale: server.locale || '',
  }
}

async function fetchServers(query: string, offset: number) {
  if (!supabaseUrl) throw new Error('Supabase URL is not configured')
  const params = new URLSearchParams({ country: 'TH', limit: String(PAGE_SIZE), offset: String(offset) })
  if (query.trim()) params.set('q', query.trim())
  const response = await fetch(`${supabaseUrl}/functions/v1/fivem-directory?${params.toString()}`)
  const payload = await response.json() as FiveMListResponse
  if (!response.ok) throw new Error(payload.error || `HTTP ${response.status}`)
  const updatedAt = payload.data?.updatedAt || ''
  let mediaRows: Array<{ cfx_server_id: string | null; logo_url: string | null; banner_url: string | null; short_description: string | null; description: string | null; discord_url: string | null; website_url: string | null }> = []
  if (supabase) {
    const { data } = await supabase
      .from('servers')
      .select('cfx_server_id,logo_url,banner_url,short_description,description,discord_url,website_url')
      .eq('visibility', 'published')
      .not('cfx_server_id', 'is', null)
    mediaRows = (data || []) as typeof mediaRows
  }
  const mediaById = new Map(mediaRows.map(row => [row.cfx_server_id, row]))
  return {
    servers: (payload.servers || []).map(server => {
      const mapped = mapServer(server, updatedAt)
      const media = mediaById.get(server.id)
      return {
        ...mapped,
        image: media?.banner_url || '',
        logo: media?.logo_url || mapped.logo,
        description: media?.short_description || media?.description || mapped.description,
        discordUrl: media?.discord_url || '',
        websiteUrl: media?.website_url || '',
      }
    }),
    total: payload.total || 0,
    updatedAt,
  }
}

export function usePublicServers(query = '') {
  const [servers, setServers] = useState<DirectoryServer[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [updatedAt, setUpdatedAt] = useState('')
  const [total, setTotal] = useState(0)

  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      setLoading(true)
      setError('')
      try {
        const result = await fetchServers(query, 0)
        if (!active) return
        setServers(result.servers)
        setTotal(result.total)
        setUpdatedAt(result.updatedAt)
      } catch (err) {
        if (active) {
          setServers([])
          setError(err instanceof Error ? err.message : 'โหลดรายการเซิร์ฟเวอร์ไม่สำเร็จ')
        }
      } finally {
        if (active) setLoading(false)
      }
    }, 300)
    return () => { active = false; clearTimeout(timer) }
  }, [query])

  const loadMore = async () => {
    if (loading || loadingMore || servers.length >= total) return
    setLoadingMore(true)
    setError('')
    try {
      const result = await fetchServers(query, servers.length)
      setServers(current => [...current, ...result.servers])
      setTotal(result.total)
      setUpdatedAt(result.updatedAt)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'โหลดข้อมูลเพิ่มเติมไม่สำเร็จ')
    } finally {
      setLoadingMore(false)
    }
  }

  return { servers, loading, loadingMore, error, updatedAt, total, hasMore: servers.length < total, loadMore }
}
