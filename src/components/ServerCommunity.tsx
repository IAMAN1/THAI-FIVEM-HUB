import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { MessageSquare, Send, ThumbsDown, ThumbsUp, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Comment = { id: string; user_id: string; content: string; created_at: string; author: string; avatar_url: string | null }
type Props = { serverId: string; userId?: string; onRequireLogin: () => void }

export default function ServerCommunity({ serverId, userId, onRequireLogin }: Props) {
  const [likes, setLikes] = useState(0)
  const [dislikes, setDislikes] = useState(0)
  const [reaction, setReaction] = useState<'like' | 'dislike' | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [commentCount, setCommentCount] = useState(0)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    if (!supabase) return
    setLoading(true)
    const [r, c] = await Promise.all([
      supabase.from('server_reactions').select('user_id,reaction').eq('server_id', serverId),
      supabase.from('server_comments').select('id,user_id,content,created_at', { count: 'exact' }).eq('server_id', serverId).order('created_at', { ascending: false }).limit(50),
    ])
    if (r.error || c.error) { setError(r.error?.message || c.error?.message || 'โหลดข้อมูลไม่สำเร็จ'); setLoading(false); return }
    const reactions = r.data || []
    setLikes(reactions.filter(x => x.reaction === 'like').length)
    setDislikes(reactions.filter(x => x.reaction === 'dislike').length)
    setReaction(userId ? (reactions.find(x => x.user_id === userId)?.reaction as 'like' | 'dislike' | undefined) || null : null)
    setCommentCount(c.count || 0)
    const rows = c.data || []
    const ids = [...new Set(rows.map(x => x.user_id))]
    const { data: profiles } = ids.length ? await supabase.from('profiles').select('id,display_name,username,avatar_url').in('id', ids) : { data: [] }
    const profileMap = new Map((profiles || []).map(p => [p.id, p]))
    setComments(rows.map(x => {
      const p = profileMap.get(x.user_id)
      return { ...x, author: p?.display_name || p?.username || 'สมาชิก', avatar_url: p?.avatar_url || null }
    }))
    setError('')
    setLoading(false)
  }, [serverId, userId])

  useEffect(() => { void refresh() }, [refresh])

  const vote = async (value: 'like' | 'dislike') => {
    if (!userId) { onRequireLogin(); return }
    if (!supabase || busy) return
    setBusy(true)
    const result = reaction === value
      ? await supabase.from('server_reactions').delete().eq('server_id', serverId).eq('user_id', userId)
      : await supabase.from('server_reactions').upsert({ server_id: serverId, user_id: userId, reaction: value }, { onConflict: 'server_id,user_id' })
    if (result.error) setError(result.error.message)
    await refresh()
    setBusy(false)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!userId) { onRequireLogin(); return }
    const content = draft.trim()
    if (!supabase || !content || busy) return
    setBusy(true)
    const { error: e } = await supabase.from('server_comments').insert({ server_id: serverId, user_id: userId, content })
    if (e) setError(e.message)
    else setDraft('')
    await refresh()
    setBusy(false)
  }

  const remove = async (id: string) => {
    if (!supabase || !userId || busy) return
    setBusy(true)
    const { error: e } = await supabase.from('server_comments').delete().eq('id', id).eq('user_id', userId)
    if (e) setError(e.message)
    await refresh()
    setBusy(false)
  }

  return <>
    <div className="absolute right-0 top-0 z-10 inline-flex h-10 items-center rounded-full border border-white/[0.06] bg-[#292929] px-1.5 text-white shadow-sm">
      <button onClick={() => void vote('like')} disabled={busy} aria-label={`ถูกใจเซิร์ฟเวอร์ มี ${likes.toLocaleString('th-TH')} ไลก์`} title="ถูกใจ" className={`inline-flex h-8 items-center gap-2 rounded-full px-3 text-xs transition hover:bg-white/[0.06] disabled:opacity-50 ${reaction === 'like' ? 'text-white' : 'text-slate-100'}`}>
        <ThumbsUp size={19} strokeWidth={2.1} className={reaction === 'like' ? 'fill-white' : ''}/>
        <b className="whitespace-nowrap font-medium">{likes.toLocaleString('th-TH', { notation: 'compact', maximumFractionDigits: 1 })}</b>
      </button>
      <span className="mx-1 h-6 w-px bg-white/20" aria-hidden="true"/>
      <button onClick={() => void vote('dislike')} disabled={busy} aria-label={`ไม่ถูกใจเซิร์ฟเวอร์ มี ${dislikes.toLocaleString('th-TH')} ดิสไลก์`} title="ไม่ถูกใจ" className={`inline-flex h-8 w-11 items-center justify-center rounded-full transition hover:bg-white/[0.06] disabled:opacity-50 ${reaction === 'dislike' ? 'text-white' : 'text-slate-100'}`}>
        <ThumbsDown size={19} strokeWidth={2.1} className={reaction === 'dislike' ? 'fill-white' : ''}/>
      </button>
    </div>
    <section className="mt-7 border-t border-white/10 pt-5">
    <div className="flex items-center justify-between">
      <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-200"><MessageSquare size={16} className="text-blue-400"/> ความคิดเห็นจากชุมชน</h4>
      <span className="text-[11px] text-slate-500">{commentCount.toLocaleString('th-TH')} ความคิดเห็น</span>
    </div>
    <form onSubmit={submit} className="mt-4 flex gap-2">
      <input value={draft} onChange={e => setDraft(e.target.value)} maxLength={1000} placeholder={userId ? 'เขียนความคิดเห็น...' : 'เข้าสู่ระบบก่อนเพื่อแสดงความคิดเห็น'} disabled={!userId || busy} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-xs text-white outline-none placeholder:text-slate-600 disabled:opacity-60"/>
      <button type="submit" disabled={!userId || !draft.trim() || busy} className="inline-flex items-center gap-2 rounded-lg bg-blue-500 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"><Send size={13}/> ส่ง</button>
    </form>
    {error && <p role="alert" className="mt-3 text-xs text-rose-300">{error}</p>}
    <div className="mt-4 space-y-3">
      {loading ? <p className="py-4 text-center text-xs text-slate-500">กำลังโหลดความคิดเห็น...</p> : comments.length ? comments.map(item => <article key={item.id} className="rounded-lg border border-white/[.06] bg-black/15 p-3">
        <div className="flex items-center gap-2">
          {item.avatar_url ? <img src={item.avatar_url} alt="" className="h-7 w-7 rounded-full object-cover"/> : <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-500/15 text-xs text-blue-300">{item.author.slice(0,1)}</div>}
          <span className="text-xs font-medium text-slate-200">{item.author}</span>
          <time className="text-[10px] text-slate-600">{new Date(item.created_at).toLocaleString('th-TH')}</time>
          {item.user_id === userId && <button type="button" onClick={() => void remove(item.id)} aria-label="ลบความคิดเห็น" className="ml-auto text-slate-600 hover:text-rose-300"><Trash2 size={13}/></button>}
        </div>
        <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-6 text-slate-300">{item.content}</p>
      </article>) : <p className="py-5 text-center text-xs text-slate-500">ยังไม่มีความคิดเห็น</p>}
    </div>
    {commentCount > comments.length && <p className="mt-3 text-center text-[10px] text-slate-600">แสดง 50 ความคิดเห็นล่าสุดจาก {commentCount.toLocaleString('th-TH')} รายการ</p>}
    </section>
  </>
}
