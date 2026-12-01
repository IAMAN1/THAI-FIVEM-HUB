import { useEffect, useState } from 'react'
import { X, ArrowUpRight, Megaphone } from 'lucide-react'
import { supabase } from '../lib/supabase'

type PopupRow = { id:string; title:string|null; message:string|null; image_url:string|null; button_text:string|null; button_url:string|null }

export default function SitePopup() {
  const [popup,setPopup] = useState<PopupRow|null>(null)
  const [closed,setClosed] = useState(false)
  useEffect(() => {
    let alive = true
    const load = async () => {
      if (!supabase) return
      const {data} = await supabase.from('site_popups')
        .select('id,title,message,image_url,button_text,button_url')
        .eq('is_active',true)
        .or('starts_at.is.null,starts_at.lte.'+new Date().toISOString())
        .or('ends_at.is.null,ends_at.gt.'+new Date().toISOString())
        .order('updated_at',{ascending:false})
        .limit(1)
      if (alive && data?.[0]) setPopup(data[0] as PopupRow)
    }
    void load()
    return () => { alive = false }
  },[])
  useEffect(() => {
    if (!popup || closed) return
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event:KeyboardEvent) => { if(event.key==='Escape') setClosed(true) }
    window.addEventListener('keydown',onKey)
    return () => { document.body.style.overflow = old; window.removeEventListener('keydown',onKey) }
  },[popup,closed])
  if (!popup || closed) return null
  return <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-md" onMouseDown={e=>{if(e.target===e.currentTarget)setClosed(true)}}>
    <section role="dialog" aria-modal="true" aria-labelledby={popup.title ? 'site-popup-title' : undefined} className={`relative my-auto w-full overflow-hidden rounded-3xl border border-blue-300/20 bg-[#101827] shadow-[0_30px_100px_rgba(0,0,0,.65)] ${popup.image_url && !popup.title && !popup.message && !popup.button_text ? 'max-w-4xl bg-black' : 'max-w-xl'}`}>
      <button onClick={()=>setClosed(true)} aria-label="ปิดประกาศ" className="absolute right-3 top-3 z-10 rounded-full border border-white/15 bg-black/50 p-2 text-white backdrop-blur transition hover:bg-white/15"><X size={18}/></button>
      {popup.image_url ? <img src={popup.image_url} alt={popup.title || 'ประกาศจาก THAI FIVEM HUB'} className={`w-full ${!popup.title && !popup.message && !popup.button_text ? 'max-h-[82vh] object-contain' : 'max-h-[46vh] object-cover'}`}/> : <div className="flex h-36 items-center justify-center bg-gradient-to-br from-blue-600/30 via-[#132c51] to-cyan-500/10"><Megaphone size={46} className="text-blue-300"/></div>}
      <div className="p-6 sm:p-8">
        <p className="text-[10px] font-bold tracking-[.24em] text-cyan-300">THAI FIVEM HUB · ANNOUNCEMENT</p>
        <h2 id="site-popup-title" className="mt-3 whitespace-pre-wrap text-2xl font-extrabold leading-tight text-white sm:text-3xl">{popup.title}</h2>
        {popup.message && <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-300">{popup.message}</p>}
        <div className="mt-7 flex flex-wrap gap-3">
          {popup.button_text && popup.button_url && <a href={popup.button_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-400">{popup.button_text}<ArrowUpRight size={16}/></a>}
          <button onClick={()=>setClosed(true)} className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/5">ปิดหน้าต่าง</button>
        </div>
      </div>
    </section>
  </div>
}
