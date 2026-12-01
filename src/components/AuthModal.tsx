import { useState } from 'react'
import { X, MessageCircle, LoaderCircle } from 'lucide-react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

type Props = { onClose: () => void }

export default function AuthModal({ onClose }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const signInWithDiscord = async () => {
    if (!supabase) return
    setBusy(true)
    setError('')
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: 'discord',
      options: { redirectTo: 'https://thai-fivem-hub.pages.dev' },
    })
    if (authError) {
      setError(authError.message)
      setBusy(false)
    }
  }

  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={onClose}>
    <section role="dialog" aria-modal="true" aria-labelledby="auth-title" onMouseDown={e => e.stopPropagation()} className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111722] p-6 shadow-2xl">
      <div className="mb-7 flex items-start justify-between">
        <div>
          <p className="text-[10px] font-bold tracking-[.22em] text-blue-400">THAI FIVEM HUB ACCOUNT</p>
          <h2 id="auth-title" className="mt-2 text-2xl font-bold">เข้าสู่ระบบด้วย Discord</h2>
          <p className="mt-2 text-xs leading-6 text-slate-400">ใช้บัญชี Discord ของคุณเพื่อสมัครสมาชิกหรือเข้าสู่ระบบ THAI FIVEM HUB</p>
        </div>
        <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white" aria-label="ปิด"><X size={18}/></button>
      </div>
      {!isSupabaseConfigured ? <div className="rounded-xl border border-amber-400/20 bg-amber-400/[.06] p-4 text-sm leading-6 text-amber-200">ยังไม่ได้ตั้งค่า Supabase กรุณาตั้งค่า VITE_SUPABASE_URL และ VITE_SUPABASE_PUBLISHABLE_KEY ก่อนใช้งานระบบบัญชี</div> : <>
        <button disabled={busy} onClick={() => void signInWithDiscord()} className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#5865F2] py-3.5 text-sm font-bold text-white transition hover:bg-[#4752C4] disabled:cursor-not-allowed disabled:opacity-60">
          {busy ? <LoaderCircle size={19} className="animate-spin"/> : <MessageCircle size={19}/>}
          {busy ? 'กำลังเชื่อมต่อ Discord…' : 'ดำเนินการต่อด้วย Discord'}
        </button>
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-500/10 p-3 text-xs leading-5 text-red-300">{error}</p>}
        <p className="mt-5 text-center text-[11px] leading-5 text-slate-500">การสมัครสมาชิกครั้งแรกจะสร้างบัญชีให้อัตโนมัติ<br/>คุณสามารถใช้ Discord บัญชีเดิมเพื่อเข้าสู่ระบบครั้งต่อไป</p>
      </>}
    </section>
  </div>
}
