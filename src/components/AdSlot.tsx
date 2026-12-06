import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

type Ad = { id: string; title: string; description: string | null; image_url: string; target_url: string; placement: string }
type Props = { placement: string; className?: string }

function visitorKey() {
  const key = 'tfh_ad_visitor'
  let value = sessionStorage.getItem(key)
  if (!value) { value = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem(key, value) }
  return value
}

export default function AdSlot({ placement, className = '' }: Props) {
  const [ad, setAd] = useState<Ad | null>(null)
  useEffect(() => {
    let alive = true
    if (!supabase) return
    supabase.from('advertisements').select('id,title,description,image_url,target_url,placement')
      .eq('placement', placement).eq('status', 'approved').eq('is_active', true)
      .lte('starts_at', new Date().toISOString()).gte('ends_at', new Date().toISOString())
      .limit(1).maybeSingle()
      .then(({ data }) => { if (alive && data?.image_url && data?.target_url) setAd(data as Ad) })
    return () => { alive = false }
  }, [placement])
  useEffect(() => {
    if (!ad || !supabase) return
    void supabase.rpc('record_advertisement_event', { p_advertisement_id: ad.id, p_event_type: 'impression', p_visitor_key: visitorKey() })
  }, [ad])
  if (!ad) {
    if (placement !== "home_left" && placement !== "home_right") return null
    return <div aria-label={placement === "home_left" ? "พื้นที่โฆษณาด้านซ้าย" : "พื้นที่โฆษณาด้านขวา"} className={`flex aspect-[1/2] min-h-[420px] w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-white/15 bg-[#101722]/70 px-5 text-center ${className}`}><span className="rounded-md border border-white/10 bg-white/[.04] px-2.5 py-1 text-[9px] font-bold tracking-[.2em] text-slate-500">ADVERTISEMENT</span><span className="mt-4 text-sm font-semibold text-slate-400">พื้นที่โฆษณา{placement === "home_left" ? "ด้านซ้าย" : "ด้านขวา"}</span><span className="mt-2 text-[11px] leading-5 text-slate-600">300 × 600 px</span></div>
  }
  return <a href={ad.target_url} target="_blank" rel="sponsored noopener noreferrer"
    onClick={() => { if (supabase) void supabase.rpc('record_advertisement_event', { p_advertisement_id: ad.id, p_event_type: 'click', p_visitor_key: visitorKey() }) }}
    className={`group relative block overflow-hidden rounded-2xl border border-white/10 bg-[#111722] transition hover:border-blue-400/40 ${className}`}>
    <img src={ad.image_url} alt={ad.title} className="max-h-64 w-full object-cover transition duration-500 group-hover:scale-[1.01]"/>
    <span className="absolute left-3 top-3 rounded-md border border-white/20 bg-black/65 px-2 py-1 text-[9px] font-bold tracking-widest text-white">SPONSORED</span>
    {(ad.description || ad.title) && <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-4 pb-3 pt-10"><span className="block text-sm font-bold text-white">{ad.title}</span>{ad.description&&<span className="mt-1 block text-xs text-slate-300">{ad.description}</span>}</span>}
  </a>
}
