import { useState, type FormEvent } from 'react'
import { X, Mail, Lock, Chrome, MessageCircle, LoaderCircle } from 'lucide-react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

type Props = { onClose: () => void }

export default function AuthModal({ onClose }: Props) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!supabase) return
    setBusy(true); setError(''); setMessage('')
    try {
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim() } },
        })
        if (authError) throw authError
        setMessage(data.session ? 'สมัครสมาชิกสำเร็จ กำลังเข้าสู่ระบบ…' : 'สมัครสมาชิกแล้ว กรุณาตรวจสอบอีเมลเพื่อยืนยันบัญชี')
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (authError) throw authError
        onClose()
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'เกิดข้อผิดพลาด กรุณาลองใหม่')
    } finally { setBusy(false) }
  }

  const oauth = async (provider: 'google' | 'discord') => {
    if (!supabase) return
    setBusy(true); setError('')
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    })
    if (authError) { setError(authError.message); setBusy(false) }
  }

  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={onClose}>
    <section role="dialog" aria-modal="true" aria-labelledby="auth-title" onMouseDown={e => e.stopPropagation()} className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111722] p-6 shadow-2xl">
      <div className="mb-6 flex items-start justify-between"><div><p className="text-[10px] font-bold tracking-[.22em] text-blue-400">THAI FIVEM HUB ACCOUNT</p><h2 id="auth-title" className="mt-2 text-2xl font-bold">{mode === 'signin' ? 'ยินดีต้อนรับกลับ' : 'สร้างบัญชีใหม่'}</h2><p className="mt-1 text-xs text-slate-400">เข้าสู่ระบบเพื่อจัดการเซิร์ฟเวอร์และรายการโปรด</p></div><button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white" aria-label="ปิด"><X size={18}/></button></div>
      {!isSupabaseConfigured ? <div className="rounded-xl border border-amber-400/20 bg-amber-400/[.06] p-4 text-sm leading-6 text-amber-200">ยังไม่ได้ตั้งค่า Supabase กรุณากำหนด <code>VITE_SUPABASE_URL</code> และ <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> ในไฟล์ <code>.env.local</code> ก่อนใช้งานระบบบัญชี</div> : <>
        <div className="grid grid-cols-2 gap-2"><button disabled={busy} onClick={() => void oauth('google')} className="flex items-center justify-center gap-2 rounded-lg border border-white/10 py-3 text-xs font-semibold hover:bg-white/5"><Chrome size={16}/> Google</button><button disabled={busy} onClick={() => void oauth('discord')} className="flex items-center justify-center gap-2 rounded-lg border border-white/10 py-3 text-xs font-semibold hover:bg-white/5"><MessageCircle size={16}/> Discord</button></div>
        <div className="my-5 flex items-center gap-3 text-[10px] text-slate-600"><span className="h-px flex-1 bg-white/10"/><span>หรือใช้อีเมล</span><span className="h-px flex-1 bg-white/10"/></div>
        <form onSubmit={e => void submit(e)} className="space-y-3">
          {mode === 'signup' && <label className="block text-xs text-slate-400">ชื่อที่แสดง<input required maxLength={60} value={displayName} onChange={e => setDisplayName(e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-3 text-sm text-white outline-none focus:border-blue-400" placeholder="ชื่อของคุณ"/></label>}
          <label className="block text-xs text-slate-400">อีเมล<span className="relative mt-2 block"><Mail size={16} className="absolute left-3 top-3.5 text-slate-500"/><input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full rounded-lg border border-white/10 bg-[#0b0d12] py-3 pl-10 pr-3 text-sm text-white outline-none focus:border-blue-400" placeholder="you@example.com"/></span></label>
          <label className="block text-xs text-slate-400">รหัสผ่าน<span className="relative mt-2 block"><Lock size={16} className="absolute left-3 top-3.5 text-slate-500"/><input required minLength={8} type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} className="w-full rounded-lg border border-white/10 bg-[#0b0d12] py-3 pl-10 pr-3 text-sm text-white outline-none focus:border-blue-400" placeholder="อย่างน้อย 8 ตัวอักษร"/></span></label>
          {error && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-xs text-red-300">{error}</p>}
          {message && <p role="status" className="rounded-lg bg-emerald-500/10 p-3 text-xs text-emerald-300">{message}</p>}
          <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-500 py-3 text-sm font-bold text-white hover:bg-blue-400 disabled:opacity-50">{busy && <LoaderCircle size={16} className="animate-spin"/ >}{mode === 'signin' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}</button>
        </form>
        <p className="mt-5 text-center text-xs text-slate-400">{mode === 'signin' ? 'ยังไม่มีบัญชี?' : 'มีบัญชีอยู่แล้ว?'} <button onClick={() => {setMode(mode === 'signin' ? 'signup' : 'signin');setError('');setMessage('')}} className="font-semibold text-blue-400 hover:text-blue-300">{mode === 'signin' ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}</button></p>
      </>}
    </section>
  </div>
}
