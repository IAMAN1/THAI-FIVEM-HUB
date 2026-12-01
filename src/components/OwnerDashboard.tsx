import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, Plus, Pencil, Trash2, X, LoaderCircle, Server, ExternalLink, Megaphone } from 'lucide-react'
import AdsManager from './AdsManager'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

type ServerRow = {
  id: string
  name: string
  slug: string
  description: string
  short_description: string | null
  category_id: string | null
  connect_address: string | null
  website_url: string | null
  discord_url: string | null
  logo_url: string | null
  banner_url: string | null
  cfx_server_id: string | null
  max_players: number | null
  visibility: 'draft' | 'published' | 'suspended'
  verification_status: 'pending' | 'verified' | 'rejected'
  created_at: string
}

type Props = { userId: string; onClose: () => void }

const emptyForm = { name: '', description: '', short_description: '', category_id: '', connect_address: '', website_url: '', discord_url: '', logo_url: '', banner_url: '', cfx_server_id: '', max_players: '128' }
const slugify = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)

export default function OwnerDashboard({ userId, onClose }: Props) {
  const [servers, setServers] = useState<ServerRow[]>([])
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])
  const [form, setForm] = useState(emptyForm)
  const [editing, setEditing] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showAds, setShowAds] = useState(false)

  const loadServers = async () => {
    if (!supabase) return
    setLoading(true); setError('')
    const { data, error: queryError } = await supabase.from('servers')
      .select('id,name,slug,description,short_description,category_id,connect_address,website_url,discord_url,logo_url,banner_url,cfx_server_id,max_players,visibility,verification_status,created_at')
      .eq('owner_id', userId).order('created_at', { ascending: false })
    if (queryError) setError(queryError.message)
    else setServers((data ?? []) as ServerRow[])
    setLoading(false)
  }

  useEffect(() => {
    void loadServers()
    const loadCategories = async () => {
      if (!supabase) return
      const { data, error: categoryError } = await supabase.from('server_categories').select('id,name').order('sort_order')
      if (categoryError) setError(categoryError.message)
      else setCategories(data ?? [])
    }
    void loadCategories()
  }, [userId])

  const openCreate = () => { setEditing(null); setForm(emptyForm); setShowForm(true); setError(''); setNotice('') }
  const openEdit = (item: ServerRow) => {
    setEditing(item.id)
    setForm({ name:item.name, description:item.description, short_description:item.short_description ?? '', category_id:item.category_id ?? '', connect_address:item.connect_address ?? '', website_url:item.website_url ?? '', discord_url:item.discord_url ?? '', logo_url:item.logo_url ?? '', banner_url:item.banner_url ?? '', cfx_server_id:item.cfx_server_id ?? '', max_players:String(item.max_players ?? 128) })
    setShowForm(true); setError(''); setNotice('')
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!supabase) return
    setBusy(true); setError(''); setNotice('')
    const payload = {
      name: form.name.trim(),
      slug: slugify(form.name) || `server-${Date.now()}`,
      description: form.description.trim(),
      short_description: form.short_description.trim() || null,
      category_id: form.category_id || null,
      connect_address: form.connect_address.trim() || null,
      website_url: form.website_url.trim() || null,
      discord_url: form.discord_url.trim() || null,
      logo_url: form.logo_url.trim() || null,
      banner_url: form.banner_url.trim() || null,
      cfx_server_id: form.cfx_server_id.trim() || null,
      max_players: Number(form.max_players),
      ...(editing ? {} : { owner_id: userId, visibility: 'draft' as const }),
    }
    try {
      const result = editing
        ? await supabase.from('servers').update(payload).eq('id', editing).eq('owner_id', userId)
        : await supabase.from('servers').insert(payload)
      if (result.error) throw result.error
      setShowForm(false); setNotice(editing ? 'บันทึกการแก้ไขแล้ว' : 'เพิ่มเซิร์ฟเวอร์แล้ว (สถานะฉบับร่าง)')
      await loadServers()
    } catch (e) { setError(e instanceof Error ? e.message : 'บันทึกไม่สำเร็จ') }
    finally { setBusy(false) }
  }

  const remove = async (item: ServerRow) => {
    if (!supabase || !window.confirm(`ยืนยันลบเซิร์ฟเวอร์ "${item.name}" หรือไม่? การลบไม่สามารถย้อนกลับได้`)) return
    setError(''); setNotice('')
    const { error: deleteError } = await supabase.from('servers').delete().eq('id', item.id).eq('owner_id', userId)
    if (deleteError) setError(deleteError.message)
    else { setNotice('ลบเซิร์ฟเวอร์แล้ว'); await loadServers() }
  }

  const updateField = (key: keyof typeof emptyForm, value: string) => setForm(current => ({ ...current, [key]: value }))

  if (showAds) return <AdsManager userId={userId} onClose={() => setShowAds(false)} />

  return <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#0b0d12] text-slate-100">
    <header className="sticky top-0 z-10 border-b border-white/10 bg-[#0b0d12]/90 backdrop-blur"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><button onClick={onClose} className="flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ArrowLeft size={17}/> กลับหน้าเว็บไซต์</button><p className="text-xs font-bold tracking-widest">OWNER DASHBOARD</p><button onClick={onClose} aria-label="ปิด" className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><X size={18}/></button></div></header>
    <main className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-[10px] font-bold tracking-[.22em] text-blue-400">SERVER MANAGEMENT</p><h1 className="mt-2 text-3xl font-bold">จัดการเซิร์ฟเวอร์ของคุณ</h1><p className="mt-2 text-sm text-slate-400">เพิ่ม แก้ไข และจัดการข้อมูลเมือง FiveM ที่คุณเป็นเจ้าของ</p></div><div className="flex flex-wrap gap-2"><button onClick={() => setShowAds(true)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/25 bg-cyan-400/10 px-5 py-3 text-sm font-bold text-cyan-200 hover:bg-cyan-400/15"><Megaphone size={17}/> โฆษณาและโปรโมท</button><button onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-bold hover:bg-blue-400"><Plus size={17}/> เพิ่มเซิร์ฟเวอร์</button></div></div>
      {!isSupabaseConfigured && <p className="mt-6 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">ยังไม่ได้เชื่อมต่อ Supabase</p>}
      {error && <p role="alert" className="mt-5 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {notice && <p role="status" className="mt-5 rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-300">{notice}</p>}
      {showForm && <form onSubmit={e => void save(e)} className="mt-7 rounded-2xl border border-blue-400/20 bg-[#111722] p-5"><div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-bold">{editing ? 'แก้ไขเซิร์ฟเวอร์' : 'เพิ่มเซิร์ฟเวอร์ใหม่'}</h2><button type="button" onClick={() => setShowForm(false)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><X size={17}/></button></div>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-xs text-slate-400">ชื่อเซิร์ฟเวอร์ *<input required minLength={2} maxLength={80} value={form.name} onChange={e=>updateField('name',e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white outline-none focus:border-blue-400"/></label>
          <label className="text-xs text-slate-400">หมวดหมู่<select value={form.category_id} onChange={e=>updateField('category_id',e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white outline-none focus:border-blue-400"><option value="">เลือกหมวดหมู่</option>{categories.map(category=><option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <label className="text-xs text-slate-400">ที่อยู่ FiveM (host:port)<input value={form.connect_address} onChange={e=>updateField('connect_address',e.target.value)} placeholder="play.example.com:30120" className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white outline-none focus:border-blue-400"/></label>
          <label className="text-xs text-slate-400">คำอธิบายสั้น<input maxLength={180} value={form.short_description} onChange={e=>updateField('short_description',e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white outline-none focus:border-blue-400"/></label>
          <label className="text-xs text-slate-400">จำนวนผู้เล่นสูงสุด<input required type="number" min="1" max="4096" value={form.max_players} onChange={e=>updateField('max_players',e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white outline-none focus:border-blue-400"/></label>
          <label className="text-xs text-slate-400">เว็บไซต์<input type="url" value={form.website_url} onChange={e=>updateField('website_url',e.target.value)} placeholder="https://" className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white outline-none focus:border-blue-400"/></label>
          <label className="text-xs text-slate-400">Discord Invite URL<input type="url" value={form.discord_url} onChange={e=>updateField('discord_url',e.target.value)} placeholder="https://discord.gg/..." className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white outline-none focus:border-blue-400"/></label>
          <label className="text-xs text-slate-400">Logo URL<input type="url" value={form.logo_url} onChange={e=>updateField('logo_url',e.target.value)} placeholder="https://example.com/logo.png" className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white outline-none focus:border-blue-400"/></label>
          <label className="text-xs text-slate-400">CFX Server ID<input value={form.cfx_server_id} onChange={e=>updateField('cfx_server_id',e.target.value)} placeholder="เช่น leevq7j (จาก cfx.re/join/ID)" pattern="[A-Za-z0-9]{3,32}" className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white outline-none focus:border-blue-400"/></label>
          <label className="text-xs text-slate-400">Banner URL<input type="url" value={form.banner_url} onChange={e=>updateField('banner_url',e.target.value)} placeholder="https://example.com/banner.jpg" className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white outline-none focus:border-blue-400"/></label>
        </div>
        <label className="mt-4 block text-xs text-slate-400">รายละเอียดเซิร์ฟเวอร์ *<textarea required minLength={10} maxLength={5000} rows={4} value={form.description} onChange={e=>updateField('description',e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white outline-none focus:border-blue-400"/></label>
        <p className="mt-3 text-[11px] text-slate-500">เมื่อเพิ่มใหม่ ระบบจะบันทึกเป็นฉบับร่าง (Draft) จนกว่าจะผ่านการตรวจสอบและเผยแพร่</p>
        <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={()=>setShowForm(false)} className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-slate-300">ยกเลิก</button><button disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-blue-500 px-5 py-2.5 text-sm font-bold disabled:opacity-50">{busy && <LoaderCircle size={15} className="animate-spin"/>}บันทึก</button></div>
      </form>}
      <section className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-[#111722]"><div className="flex items-center justify-between border-b border-white/10 p-5"><div><h2 className="font-bold">เซิร์ฟเวอร์ของฉัน</h2><p className="mt-1 text-xs text-slate-500">{servers.length} รายการ</p></div><Server className="text-blue-400"/></div>
        {loading ? <div className="p-10 text-center text-sm text-slate-400"><LoaderCircle className="mx-auto mb-2 animate-spin"/>กำลังโหลดข้อมูล…</div> : servers.length === 0 ? <div className="p-12 text-center"><Server size={28} className="mx-auto text-slate-600"/><p className="mt-3 text-sm text-slate-300">ยังไม่มีเซิร์ฟเวอร์</p><button onClick={openCreate} className="mt-3 text-xs font-semibold text-blue-400">เพิ่มเซิร์ฟเวอร์แรกของคุณ</button></div> : <div className="divide-y divide-white/[.06]">{servers.map(item=><article key={item.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{item.name}</h3><span className={`rounded-md px-2 py-1 text-[10px] ${item.visibility==='published'?'bg-emerald-500/10 text-emerald-300':'bg-amber-500/10 text-amber-300'}`}>{item.visibility==='published'?'เผยแพร่แล้ว':'ฉบับร่าง'}</span><span className="rounded-md bg-white/5 px-2 py-1 text-[10px] text-slate-400">ตรวจสอบ: {item.verification_status}</span></div><p className="mt-1 truncate text-xs text-slate-500">{item.connect_address || 'ยังไม่ได้ระบุที่อยู่'} · สร้างเมื่อ {new Date(item.created_at).toLocaleDateString('th-TH')}</p></div><div className="flex gap-2"><button onClick={()=>openEdit(item)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs hover:border-blue-400/40"><Pencil size={13}/> แก้ไข</button><button onClick={()=>void remove(item)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/20 px-3 py-2 text-xs text-red-300 hover:bg-red-500/10"><Trash2 size={13}/> ลบ</button>{item.website_url && <a href={item.website_url} target="_blank" rel="noreferrer" className="rounded-lg border border-white/10 p-2 text-slate-400"><ExternalLink size={14}/></a>}</div></article>)}</div>}
      </section>
      <p className="mt-5 text-xs leading-6 text-slate-600">การแก้ไขข้อมูลจำกัดเฉพาะบัญชีเจ้าของเซิร์ฟเวอร์และถูกบังคับใช้ซ้ำที่ฐานข้อมูลด้วย Row Level Security</p>
    </main>
  </div>
}
