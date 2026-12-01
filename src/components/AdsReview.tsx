import { useEffect, useState } from 'react'
import { ArrowLeft, Check, X, ShieldCheck, ExternalLink } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Campaign = { id: string; server_id: string; title: string; description: string | null; image_url: string | null; target_url: string | null; placement: string; starts_at: string; ends_at: string; status: string; created_at: string }
type Props = { userId: string; onClose: () => void }

export default function AdsReview({ userId, onClose }: Props) {
  const [rows,setRows] = useState<Campaign[]>([])
  const [names,setNames] = useState<Record<string,string>>({})
  const [loading,setLoading] = useState(true)
  const [busy,setBusy] = useState<string|null>(null)
  const [error,setError] = useState('')
  const load = async () => {
    if (!supabase) return
    setLoading(true)
    const {data,error:queryError}=await supabase.from('advertisements').select('id,server_id,title,description,image_url,target_url,placement,starts_at,ends_at,status,created_at').in('status',['pending','rejected']).order('created_at',{ascending:false})
    if(queryError) setError(queryError.message)
    else {
      const campaigns=(data??[]) as Campaign[]; setRows(campaigns)
      const ids=[...new Set(campaigns.map(x=>x.server_id))]
      if(ids.length){const {data:servers}=await supabase.from('servers').select('id,name').in('id',ids);const next:Record<string,string>={};for(const s of servers??[])next[s.id]=s.name;setNames(next)}
    }
    setLoading(false)
  }
  useEffect(()=>{void load()},[])
  const review=async(row:Campaign,approved:boolean)=>{
    if(!supabase)return
    setBusy(row.id);setError('')
    const patch=approved?{status:'approved',is_active:true,approved_by:userId,approved_at:new Date().toISOString(),rejection_reason:null}:{status:'rejected',is_active:false,approved_by:userId,approved_at:new Date().toISOString(),rejection_reason:'ไม่ผ่านการตรวจสอบ กรุณาติดต่อทีมงาน'}
    const {error:updateError}=await supabase.from('advertisements').update(patch).eq('id',row.id)
    if(updateError)setError(updateError.message);else await load()
    setBusy(null)
  }
  return <div className="fixed inset-0 z-[80] overflow-y-auto bg-[#090d15] text-slate-100"><header className="sticky top-0 z-10 border-b border-white/10 bg-[#090d15]/90 backdrop-blur"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><button onClick={onClose} className="flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ArrowLeft size={17}/> กลับ</button><p className="text-xs font-bold tracking-widest">ADVERTISEMENT REVIEW</p><ShieldCheck className="text-cyan-300"/></div></header>
    <main className="mx-auto max-w-6xl px-5 py-10"><p className="text-[10px] font-bold tracking-[.22em] text-cyan-300">STAFF CONTROL</p><h1 className="mt-2 text-3xl font-bold">ตรวจสอบคำขอโฆษณา</h1><p className="mt-2 text-sm text-slate-400">ตรวจสอบเนื้อหา ลิงก์ และช่วงเวลาของแคมเปญก่อนอนุมัติให้เผยแพร่</p>
      {error&&<p className="mt-5 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {loading?<p className="py-16 text-center text-sm text-slate-400">กำลังโหลด...</p>:rows.length===0?<div className="mt-8 rounded-2xl border border-white/10 bg-[#111722] p-12 text-center text-sm text-slate-400">ไม่มีคำขอที่รอตรวจสอบ</div>:<div className="mt-8 space-y-4">{rows.map(row=><article key={row.id} className="overflow-hidden rounded-2xl border border-white/10 bg-[#111722]"><div className="grid gap-5 p-5 md:grid-cols-[260px_1fr]">{row.image_url&&<img src={row.image_url} alt="" className="h-40 w-full rounded-xl bg-black/30 object-cover"/>}<div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold">{row.title}</h2><span className="rounded-full bg-amber-400/10 px-2 py-1 text-[10px] text-amber-200">{row.status==='pending'?'รอตรวจสอบ':'ถูกปฏิเสธ'}</span></div><p className="mt-1 text-xs text-slate-500">{names[row.server_id]||'เซิร์ฟเวอร์'} · {row.placement}</p>{row.description&&<p className="mt-3 text-sm text-slate-300">{row.description}</p>}<p className="mt-3 text-xs text-slate-500">{new Date(row.starts_at).toLocaleString('th-TH')} – {new Date(row.ends_at).toLocaleString('th-TH')}</p>{row.target_url&&<a href={row.target_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-blue-300">ตรวจลิงก์ปลายทาง <ExternalLink size={12}/></a>}</div></div><div className="flex justify-end gap-2 border-t border-white/10 p-4"><button disabled={busy===row.id} onClick={()=>void review(row,false)} className="inline-flex items-center gap-2 rounded-lg border border-red-400/20 px-4 py-2 text-xs text-red-300 disabled:opacity-50"><X size={14}/> ปฏิเสธ</button><button disabled={busy===row.id} onClick={()=>void review(row,true)} className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"><Check size={14}/> อนุมัติโฆษณา</button></div></article>)}</div>}
    </main>
  </div>
}
