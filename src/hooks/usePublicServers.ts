import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export type DirectoryServer = {
  dbId: string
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

type ServerDbRow = {
  id: string
  name: string
  description: string
  short_description: string | null
  cfx_server_id: string | null
  connect_address: string | null
  max_players: number | null
  players_online: number
  is_online: boolean
  country_code: string | null
  game_type: string | null
  game_name: string | null
  map_name: string | null
  tags: string[] | null
  logo_url: string | null
  banner_url: string | null
  discord_url: string | null
  website_url: string | null
  verification_status: string
  is_featured: boolean
  last_synced_at: string | null
  source: 'owner' | 'cfx'
}

const PAGE_SIZE = 50
const DIRECTORY_FIELDS = 'id,name,description,short_description,cfx_server_id,connect_address,max_players,players_online,is_online,country_code,game_type,game_name,map_name,tags,logo_url,banner_url,discord_url,website_url,verification_status,is_featured,last_synced_at,source'

function inferCategory(gametype: string, tags: string[]) {
  const text = (gametype + ' ' + tags.join(' ')).toLowerCase()
  if (text.includes('serious')) return 'Serious RP'
  if (text.includes('training') || text.includes('practice') || text.includes('drill')) return 'Training'
  if (text.includes('roleplay') || text.includes('role play') || text.includes(' rp')) return 'Semi Serious'
  return 'Open World'
}

async function fetchServers(query: string, offset: number) {
  if (!supabase) throw new Error('Supabase is not configured')

  let directoryQuery = supabase
    .from('servers')
    .select(DIRECTORY_FIELDS, { count: 'exact' })
    .eq('source', 'cfx')
    .eq('visibility', 'published')
    .eq('game_name', 'gta5')
    .order('players_online', { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1)

  const search = query.trim().replace(/[,%()]/g, ' ').replace(/\s+/g, ' ')
  if (search) {
    directoryQuery = directoryQuery.or(`name.ilike.%${search}%,description.ilike.%${search}%,cfx_server_id.ilike.%${search}%`)
  }

  const [{ data, error, count }, { data: ownerRows, error: ownerError }] = await Promise.all([
    directoryQuery,
    supabase.from('servers')
      .select('cfx_server_id,logo_url,banner_url,short_description,description,discord_url,website_url')
      .eq('source', 'owner')
      .eq('visibility', 'published')
      .not('cfx_server_id', 'is', null),
  ])

  if (error) throw new Error(error.message)
  if (ownerError) throw new Error(ownerError.message)

  const ownerMedia = new Map((ownerRows || []).map((row) => [row.cfx_server_id, row]))
  const rows = (data || []) as unknown as ServerDbRow[]
  const servers: DirectoryServer[] = rows
    .filter((row) => row.cfx_server_id)
    .map((row) => {
      const owner = ownerMedia.get(row.cfx_server_id!)
      const tags = row.tags || []
      const gametype = row.game_type || ''
      return {
        dbId: row.id,
        id: row.cfx_server_id!,
        name: row.name,
        description: owner?.short_description || owner?.description || row.short_description || row.description || 'เซิร์ฟเวอร์ FiveM จาก Cfx.re',
        category: inferCategory(gametype, tags),
        tags,
        players: row.players_online || 0,
        maxPlayers: row.max_players || 0,
        rating: 0,
        reviews: 0,
        verified: row.verification_status === 'verified',
        featured: row.is_featured,
        image: owner?.banner_url || row.banner_url || row.logo_url || '',
        logo: owner?.logo_url || row.logo_url || '',
        address: row.connect_address || '',
        updated: row.last_synced_at || '',
        online: row.is_online,
        country: row.country_code || 'TH',
        gametype,
        mapname: row.map_name || '',
        joinUrl: `https://cfx.re/join/${row.cfx_server_id}`,
        locale: row.country_code || 'TH',
        discordUrl: owner?.discord_url || row.discord_url || '',
        websiteUrl: owner?.website_url || row.website_url || '',
      }
    })

  const updatedAt = rows.reduce((latest, row) => {
    if (!row.last_synced_at) return latest
    return !latest || row.last_synced_at > latest ? row.last_synced_at : latest
  }, '')
  return { servers, total: count || 0, updatedAt }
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
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const cached = await fetchServers(query, 0)
        if (!active) return
        setServers(cached.servers)
        setTotal(cached.total)
        setUpdatedAt(cached.updatedAt)
        setLoading(false)

        // Refresh the cached directory in the background. Users see database results first.
        if (supabase) {
          void (async () => {
            await supabase.functions.invoke('fivem-directory', { body: { action: 'sync' } })
            if (!active) return
            try {
              const refreshed = await fetchServers(query, 0)
              if (!active) return
              setServers(refreshed.servers)
              setTotal(refreshed.total)
              setUpdatedAt(refreshed.updatedAt)
            } catch {
              // Keep serving the last successful database snapshot.
            }
          })()
        }
      } catch (err) {
        if (active) {
          setServers([])
          setError(err instanceof Error ? err.message : 'โหลดรายการเซิร์ฟเวอร์จากฐานข้อมูลไม่สำเร็จ')
          setLoading(false)
        }
      }
    }

    const timer = setTimeout(() => { void load() }, 150)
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
      setUpdatedAt(result.updatedAt || updatedAt)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'โหลดข้อมูลเพิ่มเติมไม่สำเร็จ')
    } finally {
      setLoadingMore(false)
    }
  }

  return { servers, loading, loadingMore, error, updatedAt, total, hasMore: servers.length < total, loadMore }
}
