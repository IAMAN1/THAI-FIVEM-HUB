import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, Megaphone, Plus, Eye, MousePointerClick, X, Pencil } from 'lucide-react'
import { supabase } from '../lib/supabase'

type ServerOption = { id: string; name: string }
type Campaign = {
  id: string; server_id: string; title: string; description: string | null; image_url: string | null;
  target_url: string | null; placement: string; starts_at: string; ends_at: string; status: string;
  is_active: boolean; rejection_reason: string | null; created_at: string
}
type Props = { userId: string; onClose: () => void; staffMode?: boolean; role?: string }
const placements = [
  { value: 'home_left', label: 'หน้าแรก — พื้นที่โฆษณาด้านซ้าย' },
  { value: 'home_right', label: 'หน้าแรก — พื้นที่โฆษณาด้านขวา' },
  { value: 'search_top', label: 'หน้าค้นหา — ด้านบนรายการ' },
  { value: 'category_top', label: 'หน้าหมวดหมู่ — ด้านบน' },
  { value: 'featured_card', label: 'การ์ดแนะนำ — Featured' },
]
const localDate = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
const statusLabel: Record<string, string> = { pending: 'รอตรวจสอบ', approved: 'อนุมัติแล้ว', rejected: 'ไม่อนุมัติ', paused: 'หยุดชั่วคราว', expired: 'หมดเวลา' }

export default function AdsManager({ userId, onClose, staffMode = false, role = 'user' }: Props) {
  const canManageSideBanners = role === 'admin' || role === 'super_admin'
  const availablePlacements = placements.filter(p => canManageSideBanners || !['home_left', 'home_right'].includes(p.value))
  const [servers, setServers] = useState<ServerOption[]>([])
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [metrics, setMetrics] = useState<Record<string, { impressions: number; clicks: number }>>({})
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState({
    server_id: '', title: '', description: '', image_url: '', target_url: '',
    placement: 'search_top', starts_at: localDate(new Date()),
    ends_at: localDate(new Date(Date.now() + 7 * 86400000)),
  })

  const load = async () => {
    if (!supabase) return
    setLoading(true); setError('')
    let serverQuery = supabase.from('servers').select('id,name').eq('visibility', 'published')
    if (!staffMode) serverQuery = serverQuery.eq('owner_id', userId)
    const [serverResult, campaignResult] = await Promise.all([
      serverQuery.order('name'),
      supabase.from('advertisements').select('id,server_id,title,description,image_url,target_url,placement,starts_at,ends_at,status,is_active,rejection_reason,created_at').order('created_at', { ascending: false }),
    ])
    if (serverResult.error) setError(serverResult.error.message)
    else {
      const owned = serverResult.data ?? []
      setServers(owned)
      if (!form.server_id && owned[0]) setForm(v => ({ ...v, server_id: owned[0].id }))
    }
    if (campaignResult.error) setError(campaignResult.error.message)
    else {
      const rows = (campaignResult.data ?? []) as Campaign[]
      setCampaigns(rows)
      if (rows.length) {
        const { data: events, error: eventError } = await supabase.from('advertisement_events').select('advertisement_id,event_type').in('advertisement_id', rows.map(row => row.id))
        if (!eventError) {
          const next: Record<string, { impressions: number; clicks: number }> = {}
          for (const row of rows) next[row.id] = { impressions: 0, clicks: 0 }
          for (const event of events ?? []) {
            const metric = next[event.advertisement_id]
            if (metric) metric[event.event_type === 'click' ? 'clicks' : 'impressions']++
          }
          setMetrics(next)
        }
      }
    }
    setLoading(false)
  }

  useEffect(() => { void load() }, [userId, staffMode])

  const startEdit = (campaign: Campaign) => {
    if (!canManageSideBanners) return
    setEditingId(campaign.id)
    setForm({
      server_id: campaign.server_id,
      title: campaign.title,
      description: campaign.description ?? '',
      image_url: campaign.image_url ?? '',
      target_url: campaign.target_url ?? '',
      placement: campaign.placement,
      starts_at: localDate(new Date(campaign.starts_at)),
      ends_at: localDate(new Date(campaign.ends_at)),
    })
    setShowForm(true)
    setError('')
    setNotice('')
  }

  const startCreate = () => {
    setEditingId(null)
    setForm(v => ({ ...v, title: '', description: '', image_url: '', target_url: '', placement: 'search_top', starts_at: localDate(new Date()), ends_at: localDate(new Date(Date.now() + 7 * 86400000)) }))
    setShowForm(true)
    setError('')
    setNotice('')
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!supabase) return
    if (!canManageSideBanners && ['home_left', 'home_right'].includes(form.placement)) { setError('เฉพาะ Admin และ Super Admin เท่านั้นที่สามารถเพิ่มป้ายด้านซ้ายหรือด้านขวาได้'); return }
    if (new Date(form.ends_at) <= new Date(form.starts_at)) { setError('วันสิ้นสุดต้องอยู่หลังวันเริ่มต้น'); return }
    setBusy(true); setError(''); setNotice('')
    const payload = {
      server_id: form.server_id, title: form.title.trim(), description: form.description.trim() || null,
      image_url: form.image_url.trim(), target_url: form.target_url.trim(), placement: form.placement,
      starts_at: new Date(form.starts_at).toISOString(), ends_at: new Date(form.ends_at).toISOString(),
    }
    const result = editingId
      ? await supabase.from('advertisements').update(payload).eq('id', editingId)
      : await supabase.from('advertisements').insert({ ...payload, status: 'pending', is_active: false })
    if (result.error) setError(result.error.message)
    else {
      setShowForm(false)
      setNotice(editingId ? 'บันทึกการแก้ไขโฆษณาเรียบร้อย' : staffMode ? 'สร้างแคมเปญแล้ว ส่งเข้าคิวอนุมัติเพื่อเผยแพร่' : 'ส่งคำขอโฆษณาแล้ว ระบบจะแสดงผลหลังทีมงานตรวจสอบและอนุมัติ')
      setEditingId(null)
      setForm(v => ({ ...v, title: '', description: '', image_url: '', target_url: '' }))
      await load()
    }
    setBusy(false)
  }

  return <div className="fixed inset-0 z-[70] overflow-y-auto bg-[#090d15] text-slate-100">
    <header className="sticky top-0 z-10 border-b border-white/10 bg-[#090d15]/90 backdrop-blur"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><button onClick={onClose} className="flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ArrowLeft size={17}/> กลับแดชบอร์ด</button><p className="text-xs font-bold tracking-widest">{staffMode ? "ADMIN · ADVERTISEMENT MANAGER" : "ADS & PROMOTION"}</p><button onClick={onClose} aria-label="ปิด" className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><X size={18}/></button></div></header>
    <main className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-[10px] font-bold tracking-[.22em] text-cyan-300">GROW YOUR COMMUNITY</p><h1 className="mt-2 text-3xl font-bold">โฆษณาและโปรโมท</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">{staffMode ? 'สร้างและจัดการแคมเปญโฆษณาทุกเซิร์ฟเวอร์ ติดตามผลได้จากที่เดียว' : 'สร้างแคมเปญเพื่อเพิ่มการมองเห็นให้เซิร์ฟเวอร์ ติดตามยอดแสดงผลและยอดคลิกได้ในที่เดียว'}</p></div><button onClick={() => { if (showForm) { setShowForm(false); setEditingId(null) } else startCreate() }} disabled={!servers.length} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-bold hover:bg-blue-400 disabled:opacity-40"><Plus size={17}/> สร้างแคมเปญ</button></div>
      <div className="mt-7 grid gap-3 sm:grid-cols-3"><div className="rounded-xl border border-white/10 bg-[#111722] p-4"><p className="text-xs text-slate-500">แคมเปญทั้งหมด</p><p className="mt-2 text-2xl font-bold">{campaigns.length}</p></div><div className="rounded-xl border border-white/10 bg-[#111722] p-4"><p className="text-xs text-slate-500">ยอดแสดงผล</p><p className="mt-2 text-2xl font-bold">{Object.values(metrics).reduce((n,m)=>n+m.impressions,0).toLocaleString('th-TH')}</p></div><div className="rounded-xl border border-white/10 bg-[#111722] p-4"><p className="text-xs text-slate-500">ยอดคลิก</p><p className="mt-2 text-2xl font-bold">{Object.values(metrics).reduce((n,m)=>n+m.clicks,0).toLocaleString('th-TH')}</p></div></div>
      {error && <p role="alert" className="mt-5 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {notice && <p role="status" className="mt-5 rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-300">{notice}</p>}
      {showForm && <form onSubmit={e=>void submit(e)} className="mt-7 rounded-2xl border border-blue-400/20 bg-[#111722] p-5"><div className="mb-5 flex items-center justify-between"><h2 className="font-bold">{editingId ? 'แก้ไขโฆษณา' : staffMode ? 'สร้างโฆษณาใหม่' : 'สร้างคำขอโฆษณา'}</h2><button type="button" onClick={()=>{setShowForm(false);setEditingId(null)}} className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><X size={17}/></button></div>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-xs text-slate-400">เซิร์ฟเวอร์ที่ต้องการโปรโมท *<select required value={form.server_id} onChange={e=>setForm(v=>({...v,server_id:e.target.value}))} className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white"><option value="">เลือกเซิร์ฟเวอร์</option>{servers.map(server=><option key={server.id} value={server.id}>{server.name}</option>)}</select></label>
          <label className="text-xs text-slate-400">ตำแหน่งโฆษณา *<select value={form.placement} onChange={e=>setForm(v=>({...v,placement:e.target.value}))} className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white">{availablePlacements.map(p=><option key={p.value} value={p.value}>{p.label}</option>)}</select></label>
          <label className="text-xs text-slate-400 md:col-span-2">หัวข้อโฆษณา *<input required maxLength={100} value={form.title} onChange={e=>setForm(v=>({...v,title:e.target.value}))} className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white outline-none focus:border-blue-400"/></label>
          <label className="text-xs text-slate-400 md:col-span-2">คำโปรย<input maxLength={220} value={form.description} onChange={e=>setForm(v=>({...v,description:e.target.value}))} className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white outline-none focus:border-blue-400"/></label>
          <label className="text-xs text-slate-400 md:col-span-2">URL รูปแบนเนอร์ *<input required type="url" value={form.image_url} onChange={e=>setForm(v=>({...v,image_url:e.target.value}))} placeholder="https://..." className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white outline-none focus:border-blue-400"/></label>
          <label className="text-xs text-slate-400 md:col-span-2">ลิงก์ปลายทาง (Discord / เว็บไซต์ / CFX Join) *<input required type="url" value={form.target_url} onChange={e=>setForm(v=>({...v,target_url:e.target.value}))} placeholder="https://..." className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white outline-none focus:border-blue-400"/></label>
          <label className="text-xs text-slate-400">เริ่มแสดงเมื่อ *<input required type="datetime-local" value={form.starts_at} onChange={e=>setForm(v=>({...v,starts_at:e.target.value}))} className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white"/></label>
          <label className="text-xs text-slate-400">สิ้นสุดเมื่อ *<input required type="datetime-local" value={form.ends_at} onChange={e=>setForm(v=>({...v,ends_at:e.target.value}))} className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white"/></label>
        </div>
        <p className="mt-4 rounded-lg border border-amber-400/15 bg-amber-400/5 p-3 text-xs leading-5 text-amber-200">{staffMode ? 'โฆษณาที่สร้างจะอยู่ในสถานะรอตรวจสอบ ต้องเปิดใช้งานหลังตรวจสอบข้อมูลเรียบร้อย' : 'หลังส่งคำขอ แคมเปญจะอยู่ในสถานะรอตรวจสอบ และยังไม่แสดงบนเว็บไซต์จนกว่าทีมงานจะอนุมัติ การชำระเงินและราคาแพ็กเกจจะเปิดใช้ภายหลัง'}</p>
        <div className="mt-5 flex justify-end"><button disabled={busy} className="rounded-lg bg-blue-500 px-5 py-2.5 text-sm font-bold disabled:opacity-50">{busy ? 'กำลังบันทึก...' : editingId ? 'บันทึกการแก้ไข' : staffMode ? 'สร้างโฆษณา (รออนุมัติ)' : 'ส่งคำขอโปรโมท'}</button></div>
      </form>}
      <section className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-[#111722]"><div className="flex items-center justify-between border-b border-white/10 p-5"><div><h2 className="font-bold">{staffMode ? 'แคมเปญโฆษณาทั้งหมด' : 'แคมเปญของฉัน'}</h2><p className="mt-1 text-xs text-slate-500">{campaigns.length} รายการ</p></div><Megaphone className="text-cyan-300"/></div>
        {loading ? <p className="p-10 text-center text-sm text-slate-400">กำลังโหลด...</p> : campaigns.length===0 ? <div className="p-12 text-center"><Megaphone size={28} className="mx-auto text-slate-600"/><p className="mt-3 text-sm text-slate-300">ยังไม่มีแคมเปญโฆษณา</p></div> : <div className="divide-y divide-white/[.06]">{campaigns.map(c=>{const m=metrics[c.id]||{impressions:0,clicks:0};const server=servers.find(s=>s.id===c.server_id);return <article key={c.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"><div className="h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-black/30">{c.image_url&&<img src={c.image_url} alt="" className="h-full w-full object-cover"/>}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{c.title}</h3><span className={`rounded-full px-2 py-1 text-[10px] ${c.status==='approved'?'bg-emerald-500/10 text-emerald-300':c.status==='rejected'?'bg-red-500/10 text-red-300':'bg-amber-500/10 text-amber-300'}`}>{statusLabel[c.status]||c.status}</span></div><p className="mt-1 text-xs text-slate-500">{server?.name||'เซิร์ฟเวอร์'} · {placements.find(p=>p.value===c.placement)?.label||c.placement}</p><p className="mt-1 text-[11px] text-slate-600">{new Date(c.starts_at).toLocaleDateString('th-TH')} – {new Date(c.ends_at).toLocaleDateString('th-TH')}</p>{c.rejection_reason&&<p className="mt-2 text-xs text-red-300">เหตุผล: {c.rejection_reason}</p>}</div><div className="flex flex-wrap items-center gap-3"><div className="flex gap-4 text-xs text-slate-400"><span className="inline-flex items-center gap-1"><Eye size={14}/>{m.impressions}</span><span className="inline-flex items-center gap-1"><MousePointerClick size={14}/>{m.clicks}</span></div>{staffMode && canManageSideBanners && <button onClick={()=>startEdit(c)} title="แก้ไขโฆษณา" className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400/20 px-3 py-2 text-xs text-blue-300 hover:bg-blue-500/10"><Pencil size={14}/>แก้ไข</button>}{staffMode && <button onClick={async()=>{if(!supabase)return;const next=c.is_active?{is_active:false,status:'paused'}:{is_active:true,status:'approved',approved_by:userId,approved_at:new Date().toISOString(),rejection_reason:null};const {error}=await supabase.from('advertisements').update(next).eq('id',c.id);if(error)setError(error.message);else await load()}} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">{c.is_active?'หยุดโฆษณา':'เปิดโฆษณา'}</button>}</div></article>})}</div>}
      </section>
      <p className="mt-5 text-xs leading-6 text-slate-600">สถิติเป็นจำนวนผู้เข้าชมแบบไม่ซ้ำต่อแคมเปญและต่อประเภทกิจกรรมในเบราว์เซอร์เดียวกัน ไม่ใช่ระบบคิดเงินตาม impression/click</p>
    </main>
  </div>
}
