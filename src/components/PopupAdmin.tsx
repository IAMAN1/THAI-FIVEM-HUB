import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, Plus, Pencil, Trash2, X, Save, Megaphone, Eye, EyeOff } from 'lucide-react'
import { supabase } from '../lib/supabase'
import AdsManager from './AdsManager'

type PopupRow = { id:string; title:string|null; message:string|null; image_url:string|null; button_text:string|null; button_url:string|null; is_active:boolean; starts_at:string|null; ends_at:string|null; updated_at:string }
type FormState = { title:string; message:string; image_url:string; button_text:string; button_url:string; is_active:boolean; starts_at:string; ends_at:string }
const blank:FormState={title:'',message:'',image_url:'',button_text:'',button_url:'',is_active:false,starts_at:'',ends_at:''}
const toLocal=(value:string|null)=>value?new Date(value).toISOString().slice(0,16):''
export default function PopupAdmin({userId,onClose,role}:{userId:string;onClose:()=>void;role:string}) {
  const [section,setSection]=useState<'popups'|'ads'>(role==='moderator'?'ads':'popups')
  const canManagePopups=role==='admin'||role==='super_admin'
  const [rows,setRows]=useState<PopupRow[]>([])
  const [form,setForm]=useState<FormState>(blank)
  const [editing,setEditing]=useState<string|null>(null)
  const [showForm,setShowForm]=useState(false)
  const [busy,setBusy]=useState(false)
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const load=async()=>{
    if(!canManagePopups){setLoading(false);return}
    if(!supabase)return
    setLoading(true)
    const {data,error}=await supabase.from('site_popups').select('*').order('updated_at',{ascending:false})
    if(error)setError(error.message);else setRows((data??[]) as PopupRow[])
    setLoading(false)
  }
  useEffect(()=>{if(canManagePopups)void load()},[canManagePopups])
  if(section==='ads') return <AdsManager userId={userId} onClose={()=>setSection('popups')} staffMode />
  const startCreate=()=>{setEditing(null);setForm(blank);setShowForm(true);setError('');setNotice('')}
  const startEdit=(row:PopupRow)=>{
    setEditing(row.id);setForm({title:row.title??'',message:row.message??'',image_url:row.image_url??'',button_text:row.button_text??'',button_url:row.button_url??'',is_active:row.is_active,starts_at:toLocal(row.starts_at),ends_at:toLocal(row.ends_at)});setShowForm(true);setError('');setNotice('')
  }
  const save=async(e:FormEvent)=>{
    e.preventDefault();if(!supabase)return
    setBusy(true);setError('');setNotice('')
    const payload={title:form.title.trim()||null,message:form.message.trim()||null,image_url:form.image_url.trim()||null,button_text:form.button_text.trim()||null,button_url:form.button_url.trim()||null,is_active:form.is_active,starts_at:form.starts_at?new Date(form.starts_at).toISOString():null,ends_at:form.ends_at?new Date(form.ends_at).toISOString():null,created_by:userId,updated_at:new Date().toISOString()}
    const result=editing?await supabase.from('site_popups').update(payload).eq('id',editing):await supabase.from('site_popups').insert(payload)
    if(result.error)setError(result.error.message);else{setShowForm(false);setNotice('บันทึกป๊อบอัพเรียบร้อย');await load()}
    setBusy(false)
  }
  const remove=async(row:PopupRow)=>{
    if(!supabase||!window.confirm('ยืนยันลบป๊อบอัพนี้?'))return
    const {error}=await supabase.from('site_popups').delete().eq('id',row.id)
    if(error)setError(error.message);else{setNotice('ลบป๊อบอัพแล้ว');await load()}
  }
  const toggle=async(row:PopupRow)=>{
    if(!supabase)return
    const {error}=await supabase.from('site_popups').update({is_active:!row.is_active,updated_at:new Date().toISOString()}).eq('id',row.id)
    if(error)setError(error.message);else await load()
  }
  const field=(key:keyof FormState,value:string|boolean)=>setForm(v=>({...v,[key]:value}))
  return <div className="fixed inset-0 z-[85] overflow-y-auto bg-[#090d15] text-slate-100">
    <header className="sticky top-0 z-10 border-b border-white/10 bg-[#090d15]/90 backdrop-blur"><div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4"><button onClick={onClose} className="flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ArrowLeft size={17}/> กลับ</button><span className="text-xs font-bold tracking-widest">ADMIN · POPUP MANAGER</span><button onClick={onClose} aria-label="ปิด" className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><X size={18}/></button></div></header>
    <main className="mx-auto max-w-5xl px-5 py-9">
      <div className="mb-7 flex flex-wrap gap-2 rounded-xl border border-white/10 bg-[#111722] p-2">{canManagePopups&&<button onClick={()=>setSection('popups')} className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${section==='popups'?'bg-blue-500 text-white':'text-slate-400 hover:text-white'}`}>จัดการ Popup</button>}<button onClick={()=>setSection('ads')} className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${section==='ads'?'bg-blue-500 text-white':'text-slate-400 hover:text-white'}`}>จัดการโฆษณา</button></div>
      {!canManagePopups ? <div className="rounded-xl border border-white/10 bg-[#111722] p-5 text-sm text-slate-400">Moderator สามารถจัดการโฆษณาได้จากแท็บจัดการโฆษณา</div> : <>
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-bold tracking-[.22em] text-cyan-300">WEBSITE ANNOUNCEMENTS</p><h1 className="mt-2 text-3xl font-bold">จัดการป๊อบอัพเว็บไซต์</h1><p className="mt-2 text-sm text-slate-400">ผู้ดูแลระบบเท่านั้นที่สามารถเพิ่ม แก้ไข เปิด หรือปิดประกาศได้</p></div><button onClick={startCreate} className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-bold hover:bg-blue-400"><Plus size={17}/> เพิ่มป๊อบอัพ</button></div>
      {error&&<p role="alert" className="mt-5 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}{notice&&<p className="mt-5 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-300">{notice}</p>}
      {showForm&&<form noValidate onSubmit={e=>void save(e)} className="mt-7 space-y-4 rounded-2xl border border-blue-400/20 bg-[#111a29] p-5 sm:p-6">
        <div className="flex items-center justify-between"><h2 className="font-bold">{editing?'แก้ไขป๊อบอัพ':'สร้างป๊อบอัพใหม่'}</h2><button type="button" onClick={()=>setShowForm(false)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><X size={17}/></button></div>
        <label className="block text-xs text-slate-400">หัวข้อประกาศ (ไม่บังคับ)<input maxLength={120} value={form.title} onChange={e=>field('title',e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#090f19] px-4 py-3 text-sm text-white outline-none focus:border-blue-400" placeholder="เช่น แจ้งปิดปรับปรุงเว็บไซต์"/></label>
        <label className="block text-xs text-slate-400">รายละเอียด<textarea rows={4} maxLength={2000} value={form.message} onChange={e=>field('message',e.target.value)} className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-[#090f19] px-4 py-3 text-sm text-white outline-none focus:border-blue-400" placeholder="พิมพ์รายละเอียดประกาศ..."/></label>
        <label className="block text-xs text-slate-400">URL รูปภาพ (ใส่รูปอย่างเดียวได้)<input type="url" value={form.image_url} onChange={e=>field('image_url',e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#090f19] px-4 py-3 text-sm text-white outline-none focus:border-blue-400" placeholder="https://..."/></label>
        <div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs text-slate-400">ข้อความปุ่ม (ไม่บังคับ)<input value={form.button_text} onChange={e=>field('button_text',e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#090f19] px-4 py-3 text-sm text-white outline-none focus:border-blue-400" placeholder="ดูรายละเอียด"/></label><label className="block text-xs text-slate-400">ลิงก์ปุ่ม (ไม่บังคับ)<input type="url" value={form.button_url} onChange={e=>field('button_url',e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#090f19] px-4 py-3 text-sm text-white outline-none focus:border-blue-400" placeholder="https://..."/></label></div>
        <div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs text-slate-400">เริ่มแสดง (ไม่กำหนด = ทันที)<input type="datetime-local" value={form.starts_at} onChange={e=>field('starts_at',e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#090f19] px-4 py-3 text-sm text-white"/></label><label className="block text-xs text-slate-400">สิ้นสุด (ไม่กำหนด = ไม่หมดอายุ)<input type="datetime-local" value={form.ends_at} onChange={e=>field('ends_at',e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#090f19] px-4 py-3 text-sm text-white"/></label></div>
        <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/10 p-3 text-sm"><input type="checkbox" checked={form.is_active} onChange={e=>field('is_active',e.target.checked)} className="h-4 w-4 accent-blue-500"/> เปิดใช้งานป๊อบอัพทันทีเมื่อบันทึก</label>
        <div className="flex justify-end gap-2"><button type="button" onClick={()=>setShowForm(false)} className="rounded-xl border border-white/10 px-4 py-3 text-sm text-slate-300">ยกเลิก</button><button disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-bold disabled:opacity-50"><Save size={16}/>{busy?'กำลังบันทึก...':'บันทึกป๊อบอัพ'}</button></div>
      </form>}
      <div className="mt-7 space-y-3">{loading?<p className="py-12 text-center text-sm text-slate-400">กำลังโหลด...</p>:rows.length===0?<div className="rounded-2xl border border-dashed border-white/10 py-16 text-center"><Megaphone size={32} className="mx-auto text-slate-600"/><p className="mt-3 text-sm text-slate-300">ยังไม่มีป๊อบอัพ</p><p className="mt-1 text-xs text-slate-500">กด “เพิ่มป๊อบอัพ” เพื่อสร้างประกาศแรก</p></div>:rows.map(row=><article key={row.id} className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#111722] p-4 sm:flex-row sm:items-center"><div className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-[#0b1320] sm:w-36">{row.image_url?<img src={row.image_url} alt="" className="h-full w-full object-cover"/>:<div className="flex h-full items-center justify-center"><Megaphone className="text-blue-300"/></div>}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold">{row.title || (row.image_url?'ป๊อบอัพรูปภาพ':'ประกาศไม่มีหัวข้อ')}</h3><span className={row.is_active?'rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] text-emerald-300':'rounded-full bg-slate-500/10 px-2 py-1 text-[10px] text-slate-400'}>{row.is_active?'เปิดใช้งาน':'ปิดอยู่'}</span></div><p className="mt-1 line-clamp-2 whitespace-pre-wrap text-xs text-slate-400">{row.message}</p><p className="mt-2 text-[10px] text-slate-500">แก้ไขล่าสุด {new Date(row.updated_at).toLocaleString('th-TH')}</p></div><div className="flex shrink-0 gap-2"><button onClick={()=>void toggle(row)} title={row.is_active?'ปิด':'เปิด'} className="rounded-lg border border-white/10 p-2.5 text-slate-300 hover:bg-white/5">{row.is_active?<EyeOff size={16}/>:<Eye size={16}/>}</button><button onClick={()=>startEdit(row)} title="แก้ไข" className="rounded-lg border border-white/10 p-2.5 text-blue-300 hover:bg-blue-500/10"><Pencil size={16}/></button><button onClick={()=>void remove(row)} title="ลบ" className="rounded-lg border border-white/10 p-2.5 text-red-300 hover:bg-red-500/10"><Trash2 size={16}/></button></div></article>)}</div>
      </>}
    </main>
  </div>
}
