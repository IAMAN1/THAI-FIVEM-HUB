import { useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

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
}

type ServerRecord = {
  id: string
  name: string
  description: string
  short_description: string | null
  connect_address: string | null
  max_players: number | null
  verification_status: string
  is_featured: boolean
  created_at: string
  category: { name: string } | null
}

const fallbackImage = 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1200&q=85'

export function usePublicServers() {
  const [servers, setServers] = useState<DirectoryServer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const client = supabase
    if (!isSupabaseConfigured || !client) {
      setLoading(false)
      return
    }

    let active = true
    const load = async () => {
      setLoading(true)
      setError('')
      const { data, error: queryError } = await client
        .from('servers')
        .select('id,name,description,short_description,connect_address,max_players,verification_status,is_featured,created_at,category:server_categories(name)')
        .eq('visibility', 'published')
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(100)

      if (!active) return
      if (queryError) {
        setError(queryError.message)
        setServers([])
      } else {
        setServers(((data ?? []) as unknown as ServerRecord[]).map(server => ({
          id: server.id,
          name: server.name,
          description: server.short_description || server.description,
          category: server.category?.name || 'ไม่ระบุหมวดหมู่',
          tags: [],
          players: 0,
          maxPlayers: server.max_players ?? 0,
          rating: 0,
          reviews: 0,
          verified: server.verification_status === 'verified',
          featured: server.is_featured,
          image: fallbackImage,
          address: server.connect_address || '',
          updated: new Date(server.created_at).toLocaleDateString('th-TH'),
        })))
      }
      setLoading(false)
    }

    void load()
    return () => { active = false }
  }, [])

  return { servers, loading, error }
}
