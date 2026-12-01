import { useEffect, useState } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

export type UserProfile = {
  id: string
  username: string | null
  display_name: string | null
  avatar_url: string | null
  role: 'user' | 'server_owner' | 'moderator' | 'admin' | 'super_admin'
}

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const user: User | null = session?.user ?? null

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }

    let active = true
    const loadProfile = async (userId: string) => {
      const { data } = await supabase!
        .from('profiles')
        .select('id, username, display_name, avatar_url, role')
        .eq('id', userId)
        .maybeSingle()
      if (active) setProfile(data as UserProfile | null)
    }

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      if (data.session?.user) void loadProfile(data.session.user.id).finally(() => active && setLoading(false))
      else setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      if (nextSession?.user) {
        setLoading(true)
        window.setTimeout(() => { if (active) void loadProfile(nextSession.user.id).finally(() => active && setLoading(false)) }, 0)
      } else {
        setProfile(null)
        setLoading(false)
      }
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const signOut = async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  const refreshProfile = async () => {
    if (!supabase || !user) return
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, display_name, avatar_url, role')
      .eq('id', user.id)
      .maybeSingle()
    if (error) throw error
    setProfile(data as UserProfile | null)
  }

  return { user, profile, loading, signOut, refreshProfile }
}
