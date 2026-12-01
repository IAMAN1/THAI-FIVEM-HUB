import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import AuthModal from './components/AuthModal'
import OwnerDashboard from './components/OwnerDashboard'
import { useAuth } from './hooks/useAuth'
import { usePublicServers } from './hooks/usePublicServers'
import {
  Search, ArrowUpRight, Users, ShieldCheck,
  Gamepad2, Menu, X, Heart, Globe2, Plus, Sparkles, ChevronRight
} from 'lucide-react'

type ServerItem = {
  id: number | string; name: string; description: string; category: string; tags: string[];
  players: number; maxPlayers: number; rating: number; reviews: number;
  verified: boolean; featured?: boolean; image: string; address: string; updated: string;
  online?: boolean; gametype?: string; mapname?: string; joinUrl?: string; locale?: string;
  logo: string; discordUrl: string; websiteUrl: string;
}

const categories = ['ทั้งหมด', 'Serious RP', 'Semi Serious', 'Training', 'Open World']
function ServerCard({ server, index, onDetails }: { server: ServerItem; index: number; onDetails: (server: ServerItem) => void }) {
  const [saved, setSaved] = useState(false)
  return <motion.article initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .05 }} className="group overflow-hidden rounded-2xl border border-white/[.08] bg-[#111722] transition hover:-translate-y-1 hover:border-blue-400/40 hover:shadow-[0_18px_55px_rgba(0,0,0,.3)]">
    <div className="relative h-40 overflow-hidden">
      {server.image ? <img src={server.image} alt={server.name + " logo"} className="h-full w-full object-cover opacity-75 transition duration-700 group-hover:scale-105 group-hover:opacity-90" /> : <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-950 via-[#111d34] to-[#0b0d12]"><Gamepad2 size={42} className="text-blue-400/70"/></div>}
      <div className="absolute inset-0 bg-gradient-to-t from-[#111722] via-black/10 to-black/20" />
      {server.logo && <img src={server.logo} alt={server.name + " logo"} className="absolute left-4 top-4 h-12 w-12 rounded-xl border border-white/20 bg-black/50 object-contain p-1 shadow-lg"/>}
      {server.featured && <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-blue-300/20 bg-blue-500/20 px-2.5 py-1 text-[11px] font-semibold text-blue-200"><Sparkles size={12}/> FEATURED</span>}
      <button onClick={() => setSaved(!saved)} aria-label="บันทึกรายการโปรด" className="absolute right-3 top-3 rounded-full border border-white/15 bg-black/30 p-2 text-white backdrop-blur hover:bg-black/60"><Heart size={15} fill={saved ? '#60a5fa' : 'none'} className={saved ? 'text-blue-400' : ''}/></button>
      <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
        <div><p className="text-[10px] font-semibold tracking-[.2em] text-blue-300">THAILAND • FIVEM</p><h3 className="mt-1 text-xl font-bold tracking-wide text-white">{server.name}</h3></div>
        {server.verified && <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-1 text-[10px] font-medium text-emerald-300"><ShieldCheck size={12}/> VERIFIED</span>}
      </div>
    </div>
    <div className="p-4">
      <p className="min-h-[42px] text-sm leading-6 text-slate-400">{server.description}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">{server.tags.map(tag => <span key={tag} className="rounded-md border border-white/[.07] bg-white/[.035] px-2 py-1 text-[10px] text-slate-400">{tag}</span>)}</div>
      <div className="mt-4 flex items-center justify-between border-t border-white/[.07] pt-3">
        <span className="text-xs text-slate-400">CFX ID: <b className="text-slate-200">{server.id}</b></span>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400"><span className="h-2 w-2 rounded-full bg-emerald-400"/>{server.online ? 'ออนไลน์' : 'ออฟไลน์'}</span>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-300"><Users size={14} className="text-blue-400"/><b>{server.players}</b><span className="text-slate-500">/ {server.maxPlayers} ผู้เล่น</span></div>
        <button onClick={() => onDetails(server)} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-400">ดูรายละเอียด <ArrowUpRight size={14}/></button>
      </div>
    </div>
  </motion.article>
}

export default function App() {
  const currentPath = window.location.pathname
  const page = currentPath.startsWith('/search') ? 'search' : currentPath.startsWith('/categories') ? 'categories' : currentPath.startsWith('/about') ? 'about' : 'home'
  const params = new URLSearchParams(window.location.search)
  const [query, setQuery] = useState(params.get('q') || '')
  const [category, setCategory] = useState(params.get('category') || 'ทั้งหมด')
  const [sort, setSort] = useState('แนะนำ')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [selectedServer, setSelectedServer] = useState<ServerItem | null>(null)
  const [serverDetails, setServerDetails] = useState<Record<string, unknown>>({})
  const [detailsLoading, setDetailsLoading] = useState(false)
  useEffect(() => {
    let active = true
    if (!selectedServer) {
      setServerDetails({})
      return
    }
    setDetailsLoading(true)
    const baseUrl = import.meta.env.VITE_SUPABASE_URL
    const apiKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
    fetch(`${baseUrl}/functions/v1/fivem-directory?id=${encodeURIComponent(String(selectedServer.id))}`, {
      headers: apiKey ? { apikey: apiKey } : {},
    })
      .then(response => response.ok ? response.json() : Promise.reject(new Error("โหลดรายละเอียดจาก Cfx.re ไม่สำเร็จ")))
      .then(data => { if (active) setServerDetails(data.publicDetails || {}) })
      .catch(() => { if (active) setServerDetails({}) })
      .finally(() => { if (active) setDetailsLoading(false) })
    return () => { active = false }
  }, [selectedServer])
  const [showAuth, setShowAuth] = useState(false)
  const [showDashboard, setShowDashboard] = useState(false)
  const { user, profile, signOut } = useAuth()
  const { servers: liveServers, loading: serversLoading, loadingMore, error: serversError, total: serverTotal, hasMore, loadMore } = usePublicServers(query)
  const directoryServers = liveServers
  const filtered = useMemo(() => directoryServers.filter(s => (category === 'ทั้งหมด' || s.category === category) && (s.name + s.description + s.tags.join(' ')).toLowerCase().includes(query.toLowerCase())).sort((a,b) => sort === 'คะแนนสูงสุด' ? b.rating-a.rating : sort === 'ผู้เล่นมากสุด' ? b.players-a.players : Number(b.featured)-Number(a.featured)), [directoryServers, query, category, sort])
  const navClass = (target: string) => page === target ? 'text-white' : 'text-slate-400 hover:text-white'
  const categoryItems = [{name:'Serious RP',sub:'สวมบทบาทสมจริง',icon:ShieldCheck},{name:'Semi Serious',sub:'จริงจังแบบเป็นกันเอง',icon:Users},{name:'Training',sub:'ฝึกฝนและทดลองระบบ',icon:Gamepad2},{name:'Open World',sub:'อิสระไร้ขีดจำกัด',icon:Globe2}]
  return <div className="min-h-screen bg-[#0b0d12] text-slate-100">
    <div className="pointer-events-none fixed inset-0 bg-grid opacity-40" />
    <header className="sticky top-0 z-40 border-b border-white/[.07] bg-[#0b0d12]/90 backdrop-blur-xl">
      <div className="relative mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 lg:px-8">
        <a href="/" className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500 shadow-lg shadow-blue-500/20"><Gamepad2 size={22}/></div><div><p className="text-[15px] font-extrabold tracking-[.12em]">THAI <span className="text-blue-400">FIVEM</span> HUB</p><p className="text-[9px] tracking-[.22em] text-slate-500">THAILAND SERVER DIRECTORY</p></div></a>
        <nav className="hidden items-center gap-8 text-sm md:flex">
          <a className={navClass('search')} href="/search">ค้นหาเซิร์ฟเวอร์</a>
          <a className={navClass('categories')} href="/categories">หมวดหมู่</a>
          <a className={navClass('about')} href="/about">เกี่ยวกับเรา</a>
        </nav>
        <div className="hidden items-center gap-3 md:flex">{user ? <><span className="max-w-[150px] truncate text-xs text-slate-400">{profile?.display_name || user.email}</span><button onClick={() => setShowDashboard(true)} className="rounded-lg bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-400"><Plus size={15} className="mr-1 inline"/> จัดการเซิร์ฟเวอร์</button><button onClick={() => void signOut()} className="rounded-lg px-3 py-2 text-xs text-slate-400 hover:text-white">ออกจากระบบ</button></> : <><button onClick={() => setShowAuth(true)} className="rounded-lg px-4 py-2 text-sm text-slate-300 hover:text-white">เข้าสู่ระบบ</button><button onClick={() => setShowAuth(true)} className="rounded-lg bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/15 hover:bg-blue-400"><Plus size={15} className="mr-1 inline"/> เพิ่มเซิร์ฟเวอร์</button></>}</div>
        <button onClick={() => setMobileMenu(!mobileMenu)} aria-label="เปิดเมนู" className="rounded-lg border border-white/10 p-2 md:hidden">{mobileMenu ? <X/> : <Menu/>}</button>
        {mobileMenu && <div className="absolute left-0 right-0 top-[71px] border-b border-white/10 bg-[#101722] p-5 md:hidden">
          <a href="/" onClick={() => setMobileMenu(false)} className="block py-3 text-sm">หน้าหลัก</a>
          <a href="/search" onClick={() => setMobileMenu(false)} className="block py-3 text-sm">ค้นหาเซิร์ฟเวอร์</a>
          <a href="/categories" onClick={() => setMobileMenu(false)} className="block py-3 text-sm">หมวดหมู่</a>
          <a href="/about" onClick={() => setMobileMenu(false)} className="block py-3 text-sm">เกี่ยวกับเรา</a>
          <button onClick={() => {setMobileMenu(false); user ? setShowDashboard(true) : setShowAuth(true)}} className="mt-2 w-full rounded-lg bg-blue-500 py-3 text-sm font-semibold">{user ? "จัดการเซิร์ฟเวอร์" : "เข้าสู่ระบบ / เพิ่มเซิร์ฟเวอร์"}</button>
        </div>}
      </div>
    </header>
    <main className="relative min-h-[65vh]">
      {page === 'home' && <section className="relative flex min-h-[calc(100vh-150px)] items-center justify-center overflow-hidden border-b border-white/[.06] px-5 py-20 text-center">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(37,99,235,.25),transparent_55%)]"/>
        <div className="absolute -right-32 top-8 h-96 w-96 rounded-full bg-blue-500/10 blur-[100px]"/>
        <div className="relative mx-auto max-w-4xl">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/[.08] px-3 py-1.5 text-[11px] font-medium tracking-wide text-blue-300"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-400"/> THE HOME OF THAI FIVEM COMMUNITY</div>
          <h1 className="text-4xl font-bold leading-[1.2] tracking-tight sm:text-6xl lg:text-[68px]">ค้นหาเมืองที่ใช่<br/><span className="bg-gradient-to-r from-blue-300 via-blue-500 to-cyan-300 bg-clip-text text-transparent">เริ่มต้นเรื่องราวของคุณ</span></h1>
          <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">ศูนย์รวมเซิร์ฟเวอร์ FiveM ประเทศไทย เปรียบเทียบ ค้นพบเมืองใหม่ และเลือกคอมมูนิตี้ที่เหมาะกับสไตล์การเล่นของคุณ</p>
          <form action="/search" className="mx-auto mt-9 flex max-w-2xl flex-col gap-2 rounded-2xl border border-white/10 bg-[#111722]/90 p-2 shadow-2xl shadow-black/30 sm:flex-row">
            <div className="flex flex-1 items-center gap-3 px-3"><Search size={20} className="shrink-0 text-blue-400"/><input name="q" placeholder="ค้นหาชื่อเซิร์ฟเวอร์, แนวการเล่น..." className="h-12 w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"/></div>
            <button type="submit" className="rounded-xl bg-blue-500 px-7 py-3 text-sm font-semibold text-white transition hover:bg-blue-400">ค้นหาเซิร์ฟเวอร์ <ArrowUpRight size={15} className="ml-1 inline"/></button>
          </form>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-slate-500"><span>ยอดนิยม:</span>{['Serious RP','Whitelist','Beginner Friendly','Economy'].map(t => <a key={t} href={'/search?q='+encodeURIComponent(t)} className="transition hover:text-blue-300">{t}</a>)}</div>
          <div className="mt-12 flex flex-wrap justify-center gap-3"><a href="/categories" className="rounded-xl border border-white/10 px-6 py-3 text-sm text-slate-200 hover:border-blue-400/40">เลือกตามหมวดหมู่</a><a href="/about" className="rounded-xl bg-blue-500 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-400">รู้จัก THAI FIVEM HUB <ArrowUpRight size={15} className="ml-1 inline"/></a></div>
        </div>
      </section>}
      {page === 'search' && <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
        <div className="mb-8"><p className="text-[10px] font-semibold tracking-[.22em] text-blue-400">DISCOVER YOUR NEXT CITY</p><h1 className="mt-2 text-3xl font-bold">ค้นหาเซิร์ฟเวอร์ FiveM</h1><p className="mt-2 text-sm text-slate-400">ค้นหา เปรียบเทียบ และเลือกเมืองที่เหมาะกับสไตล์การเล่นของคุณ</p></div>
        <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#111722] p-3 md:flex-row">
          <div className="flex flex-1 items-center gap-3 px-3"><Search size={18} className="text-blue-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ชื่อเซิร์ฟเวอร์, คำอธิบาย หรือแท็ก..." className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-slate-500"/></div>
          <select value={category} onChange={e=>setCategory(e.target.value)} className="rounded-lg border border-white/10 bg-[#0b0d12] px-4 py-3 text-sm text-slate-200"><option>ทั้งหมด</option>{categories.slice(1).map(c=><option key={c}>{c}</option>)}</select>
          <select value={sort} onChange={e=>setSort(e.target.value)} className="rounded-lg border border-white/10 bg-[#0b0d12] px-4 py-3 text-sm text-slate-200"><option>แนะนำ</option><option>คะแนนสูงสุด</option><option>ผู้เล่นมากสุด</option></select>
        </div>
        <div className="mt-5 flex items-center justify-between"><p className="text-xs text-slate-500">{'LIVE CFX LIST · '}แสดง {filtered.length.toLocaleString('th-TH')} จาก {serverTotal.toLocaleString('th-TH')} เซิร์ฟเวอร์</p><a href="/categories" className="text-xs text-blue-400 hover:text-blue-300">ดูหมวดหมู่ทั้งหมด <ChevronRight size={13} className="inline"/></a></div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((s,i)=><ServerCard key={s.id} server={s} index={i} onDetails={setSelectedServer}/>)}</div>
        {hasMore && !serversLoading && <div className="mt-8 text-center"><button onClick={() => void loadMore()} disabled={loadingMore} className="rounded-xl border border-blue-400/30 px-6 py-3 text-sm font-semibold text-blue-300 transition hover:bg-blue-500/10 disabled:opacity-50">{loadingMore ? "กำลังโหลด..." : "โหลดเซิร์ฟเวอร์เพิ่มเติม"}</button></div>}
        {serversLoading && <p className="py-12 text-center text-sm text-slate-400">กำลังโหลดรายการเซิร์ฟเวอร์จาก Cfx.re…</p>}
        {serversError && <p role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">โหลดข้อมูลเซิร์ฟเวอร์ไม่สำเร็จ: {serversError}</p>}
        {filtered.length===0 && !serversLoading && <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center"><Search size={28} className="mx-auto text-slate-600"/><p className="mt-3 text-sm text-slate-300">ไม่พบเซิร์ฟเวอร์ที่ตรงกับการค้นหา</p><button onClick={()=>{setQuery('');setCategory('ทั้งหมด')}} className="mt-3 text-xs text-blue-400">ล้างตัวกรอง</button></div>}
      </section>}
      {page === 'categories' && <section className="mx-auto max-w-7xl px-5 py-14 lg:px-8">
        <div className="mb-9"><p className="text-[10px] font-semibold tracking-[.22em] text-blue-400">EXPLORE BY STYLE</p><h1 className="mt-2 text-3xl font-bold">หมวดหมู่เซิร์ฟเวอร์</h1><p className="mt-2 text-sm text-slate-400">เลือกแนวการเล่นที่ชอบ แล้วค้นหาเมืองที่ตรงกับคุณ</p></div>
        <div className="grid gap-4 sm:grid-cols-2">{categoryItems.map((c,i)=><a href={'/search?category='+encodeURIComponent(c.name)} key={c.name} className="group flex min-h-36 items-center gap-5 rounded-2xl border border-white/[.08] bg-[#111722] p-6 transition hover:-translate-y-1 hover:border-blue-400/40 hover:bg-blue-500/[.06]"><div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 group-hover:bg-blue-500/20"><c.icon size={25}/></div><div><p className="text-lg font-semibold">{c.name}</p><p className="mt-1 text-sm text-slate-500">{c.sub}</p><p className="mt-3 text-xs text-blue-400">ดูเซิร์ฟเวอร์ในหมวดนี้ <ArrowUpRight size={13} className="inline"/></p></div><span className="ml-auto text-2xl font-bold text-slate-700">0{i+1}</span></a>)}</div>
        <div className="mt-10 rounded-2xl border border-blue-400/15 bg-blue-500/[.06] p-6"><h2 className="text-lg font-semibold">ยังไม่แน่ใจว่าจะเลือกเมืองแบบไหน?</h2><p className="mt-2 text-sm text-slate-400">ลองค้นหาด้วยคำสำคัญ เช่น Whitelist, Beginner Friendly หรือ Economy</p><a href="/search" className="mt-4 inline-flex rounded-lg bg-blue-500 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-400">ค้นหาเซิร์ฟเวอร์ <ArrowUpRight size={14} className="ml-1 inline"/></a></div>
      </section>}
      {page === 'about' && <section className="mx-auto max-w-5xl px-5 py-14 lg:px-8">
        <div className="rounded-3xl border border-white/[.08] bg-gradient-to-br from-[#14213a] via-[#111722] to-[#0b0d12] p-8 sm:p-12"><p className="text-[10px] font-semibold tracking-[.22em] text-blue-400">ABOUT THAI FIVEM HUB</p><h1 className="mt-3 text-3xl font-bold sm:text-4xl">พื้นที่กลางของชุมชน FiveM ไทย</h1><p className="mt-5 max-w-3xl text-base leading-8 text-slate-300">THAI FIVEM HUB คือแพลตฟอร์มรวบรวมและค้นหาเซิร์ฟเวอร์ FiveM ในประเทศไทย ช่วยให้ผู้เล่นค้นพบเมืองใหม่ เปรียบเทียบแนวทางการเล่น และเลือกคอมมูนิตี้ที่เหมาะกับตัวเองได้ง่ายขึ้น</p></div>
        <div className="mt-7 grid gap-4 sm:grid-cols-3">{[{title:'ค้นพบได้ง่าย',desc:'รวมเซิร์ฟเวอร์ไว้ในที่เดียว พร้อมค้นหาตามชื่อและแนวการเล่น',icon:Search},{title:'เลือกได้ตรงใจ',desc:'จัดหมวดหมู่เพื่อช่วยให้ผู้เล่นเลือกเมืองที่เหมาะกับตัวเอง',icon:Gamepad2},{title:'เติบโตไปด้วยกัน',desc:'เปิดพื้นที่ให้เจ้าของเซิร์ฟเวอร์นำเสนอเมืองและสร้างคอมมูนิตี้',icon:Users}].map(item=><div key={item.title} className="rounded-2xl border border-white/[.08] bg-[#111722] p-6"><item.icon size={22} className="text-blue-400"/><h2 className="mt-4 font-semibold">{item.title}</h2><p className="mt-2 text-sm leading-6 text-slate-400">{item.desc}</p></div>)}</div>
        <div className="mt-8 rounded-2xl border border-white/[.08] bg-[#111722] p-7"><h2 className="text-xl font-bold">สำหรับเจ้าของเซิร์ฟเวอร์</h2><p className="mt-2 text-sm leading-7 text-slate-400">เพิ่มเซิร์ฟเวอร์ของคุณเข้าสู่ไดเรกทอรี เพื่อให้ผู้เล่นค้นพบข้อมูลและทำความรู้จักกับเมืองของคุณ</p><button onClick={() => user ? setShowDashboard(true) : setShowAuth(true)} className="mt-5 rounded-xl bg-blue-500 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-400">{user ? 'จัดการเซิร์ฟเวอร์' : 'เข้าสู่ระบบ / เพิ่มเซิร์ฟเวอร์'} <ArrowUpRight size={14} className="ml-1 inline"/></button></div>
      </section>}
    </main>
    {selectedServer && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6" onClick={() => setSelectedServer(null)}>
      <div role="dialog" aria-modal="true" aria-label={selectedServer.name} onClick={e => e.stopPropagation()} className="w-full max-w-6xl overflow-hidden rounded-xl border border-white/10 bg-[#151515] text-slate-100 shadow-2xl">
        <div className="flex h-12 items-center gap-3 bg-[#202a2d] px-4">
          <button onClick={() => setSelectedServer(null)} aria-label="ย้อนกลับ" className="rounded-md bg-black/30 p-2 text-slate-200 transition hover:bg-black/50"><ChevronRight size={16} className="rotate-180"/></button>
          <h2 className="truncate text-sm font-bold tracking-wide">{selectedServer.name}</h2>
          <span className="ml-auto hidden text-[10px] font-semibold tracking-widest text-slate-400 sm:block">THAI FIVEM HUB</span>
        </div>
        <div className="relative h-32 overflow-hidden bg-gradient-to-r from-[#102b48] via-[#125b8a] to-[#102b48] sm:h-40">
          {(selectedServer.image || selectedServer.logo) && <img src={selectedServer.image || selectedServer.logo} alt={selectedServer.name + " banner"} className="h-full w-full object-cover"/>}
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-black/5 to-black/10"/>
        </div>
        <div className="grid gap-6 bg-[#151515] p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
          <section className="min-w-0">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              {selectedServer.logo && <img src={selectedServer.logo} alt={selectedServer.name + " logo"} className="h-20 w-20 shrink-0 rounded-md border border-white/10 bg-black/30 object-contain p-1"/>}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-xl font-bold">{selectedServer.name}</h3>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${selectedServer.online ? "bg-emerald-400/10 text-emerald-300" : "bg-slate-500/15 text-slate-400"}`}>{selectedServer.online ? "ออนไลน์" : "ออฟไลน์"}</span>
                </div>
                <p className="mt-2 break-words text-xs text-slate-400">{selectedServer.discordUrl || selectedServer.address || "ข้อมูลติดต่อยังไม่ระบุ"}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5"><Users size={13}/>{selectedServer.players.toLocaleString("th-TH")} / {selectedServer.maxPlayers.toLocaleString("th-TH")}</span>
                  <span className="text-slate-600">•</span><span>CFX ID: {selectedServer.id}</span>
                  {selectedServer.locale && <><span className="text-slate-600">•</span><span>{selectedServer.locale}</span></>}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {[selectedServer.gametype || selectedServer.category, ...selectedServer.tags].filter(Boolean).filter((tag, i, arr) => arr.indexOf(tag) === i).slice(0, 12).map(tag => <span key={tag} className="rounded-sm bg-white/10 px-2 py-1 text-[10px] text-slate-300">{tag}</span>)}
                </div>
                <a href={selectedServer.joinUrl || ("https://cfx.re/join/" + selectedServer.id)} target="_blank" rel="noreferrer" className="mt-6 inline-flex min-w-36 items-center justify-center rounded-full border border-emerald-400/20 bg-emerald-500/20 px-6 py-2.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30">Connect <ArrowUpRight size={13} className="ml-1"/></a>
              </div>
            </div>
            {selectedServer.description && <div className="mt-7 border-t border-white/10 pt-5"><h4 className="text-xs font-semibold text-slate-300">รายละเอียดเซิร์ฟเวอร์</h4><p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-400">{selectedServer.description}</p></div>}
          </section>
          <aside className="border-t border-white/10 pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div className="rounded-sm border-l-4 border-amber-400 bg-amber-400/15 px-4 py-3 text-[11px] leading-5 text-amber-100">ข้อมูลเซิร์ฟเวอร์จาก Cfx.re อาจมีความล่าช้า และข้อมูลบางส่วนขึ้นอยู่กับสิ่งที่เจ้าของเซิร์ฟเวอร์เปิดเผย</div>
            <h4 className="mt-5 border-b border-white/10 pb-2 text-[11px] font-bold tracking-wide text-slate-200">รายละเอียด</h4>
            <dl className="mt-3 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-3"><dt className="text-slate-500">Game type</dt><dd className="text-right text-slate-200">{selectedServer.gametype || selectedServer.category || "ไม่ระบุ"}</dd></div>
              <div className="flex items-start justify-between gap-3"><dt className="text-slate-500">Map</dt><dd className="text-right text-slate-200">{selectedServer.mapname || "ไม่ระบุ"}</dd></div>
              <div className="flex items-start justify-between gap-3"><dt className="text-slate-500">สถานะ</dt><dd className="text-right text-slate-200">{selectedServer.online ? "ออนไลน์" : "ออฟไลน์"}</dd></div>
              <div className="flex items-start justify-between gap-3"><dt className="text-slate-500">ผู้เล่น</dt><dd className="text-right text-slate-200">{selectedServer.players.toLocaleString("th-TH")} / {selectedServer.maxPlayers.toLocaleString("th-TH")}</dd></div>
            </dl>
            {(selectedServer.discordUrl || selectedServer.websiteUrl) && <><h4 className="mt-5 border-b border-white/10 pb-2 text-[11px] font-bold tracking-wide text-slate-200">ช่องทางติดต่อ</h4><div className="mt-3 space-y-3">{selectedServer.discordUrl && <a href={selectedServer.discordUrl} target="_blank" rel="noreferrer" className="block break-all text-xs text-blue-300 underline decoration-white/20 underline-offset-2 hover:text-blue-200">Discord: {selectedServer.discordUrl}</a>}{selectedServer.websiteUrl && <a href={selectedServer.websiteUrl} target="_blank" rel="noreferrer" className="block break-all text-xs text-blue-300 underline decoration-white/20 underline-offset-2 hover:text-blue-200">เว็บไซต์: {selectedServer.websiteUrl}</a>}</div></>}
            <h4 className="mt-5 border-b border-white/10 pb-2 text-[11px] font-bold tracking-wide text-slate-200">รายละเอียดเพิ่มเติมจาก Cfx.re</h4>
            {detailsLoading ? <p className="mt-3 text-xs text-slate-500">กำลังโหลดข้อมูลจาก Cfx.re...</p> : Object.keys(serverDetails).length ? <dl className="mt-3 space-y-3 text-xs">{Object.entries(serverDetails).map(([key, value]) => {
              const label = key.replace(/^sv_/, "").replace(/[_-]+/g, " ").replace(/\b\w/g, char => char.toUpperCase())
              const text = String(value)
              const isUrl = /^https?:\/\//i.test(text)
              return <div key={key} className="flex items-start justify-between gap-3"><dt className="shrink-0 text-slate-500">{label}</dt><dd className="max-w-[70%] break-words text-right text-slate-200">{isUrl ? <a href={text} target="_blank" rel="noreferrer" className="text-blue-300 underline">{text}</a> : text}</dd></div>
            })}</dl> : <p className="mt-3 text-xs text-slate-500">เซิร์ฟเวอร์นี้ไม่ได้เปิดเผยรายละเอียดเพิ่มเติมผ่าน Cfx.re</p>}
            {selectedServer.tags.length > 0 && <><h4 className="mt-5 border-b border-white/10 pb-2 text-[11px] font-bold tracking-wide text-slate-200">Tags</h4><div className="mt-3 flex flex-wrap gap-1.5">{selectedServer.tags.map(tag => <span key={tag} className="rounded-sm bg-white/10 px-2 py-1 text-[10px] text-slate-300">{tag}</span>)}</div></>}
          </aside>
        </div>
      </div>
    </div>}
    {showAuth && <AuthModal onClose={() => setShowAuth(false)}/>}
    {showDashboard && user && <OwnerDashboard userId={user.id} onClose={() => setShowDashboard(false)}/>}
    <footer className="relative mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 border-t border-white/[.06] px-5 py-7 text-center sm:flex-row sm:text-left lg:px-8"><div className="flex items-center gap-2"><Gamepad2 size={18} className="text-blue-400"/><span className="text-xs font-bold tracking-widest">THAI FIVEM HUB</span></div><p className="text-[10px] text-slate-600">© {new Date().getFullYear()} THAI FIVEM HUB. Community-driven FiveM directory.</p><p className="text-[10px] text-slate-600">ไม่เกี่ยวข้องหรือได้รับการรับรองจาก Cfx.re / Rockstar Games</p></footer>
  </div>
}
