import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import AuthModal from './components/AuthModal'
import OwnerDashboard from './components/OwnerDashboard'
import { useAuth } from './hooks/useAuth'
import { usePublicServers } from './hooks/usePublicServers'
import { isSupabaseConfigured } from './lib/supabase'
import {
  Search, SlidersHorizontal, ChevronDown, ArrowUpRight, Users, Star, ShieldCheck,
  Gamepad2, Menu, X, Zap, Heart, Globe2, Plus, Server, Sparkles, ChevronRight
} from 'lucide-react'

type ServerItem = {
  id: number | string; name: string; description: string; category: string; tags: string[];
  players: number; maxPlayers: number; rating: number; reviews: number;
  verified: boolean; featured?: boolean; image: string; address: string; updated: string;
}

const sampleServers: ServerItem[] = [
  { id: 1, name: 'BANGKOK CITY', description: 'สัมผัสประสบการณ์ Roleplay ใจกลางกรุงเทพฯ สังคมคุณภาพและกิจกรรมจัดเต็ม', category: 'Serious RP', tags: ['Serious', 'Economy', 'Whitelist'], players: 186, maxPlayers: 256, rating: 4.9, reviews: 328, verified: true, featured: true, image: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1200&q=85', address: 'play.example.com:30120', updated: 'ตัวอย่างข้อมูล' },
  { id: 2, name: 'SIAM ROLEPLAY', description: 'เมืองแห่งโอกาส สร้างเรื่องราวและอาชีพในแบบของคุณ', category: 'Semi Serious', tags: ['Semi Serious', 'Friendly', 'Jobs'], players: 142, maxPlayers: 200, rating: 4.8, reviews: 214, verified: true, image: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1200&q=85', address: 'siam.example.com:30120', updated: 'ตัวอย่างข้อมูล' },
  { id: 3, name: 'NIGHT OWL CITY', description: 'เมืองเปิดใหม่ บรรยากาศดี ระบบหลากหลาย พร้อมต้อนรับผู้เล่นใหม่', category: 'Open World', tags: ['Open World', 'New', 'Casual'], players: 87, maxPlayers: 180, rating: 4.7, reviews: 96, verified: false, image: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1200&q=85', address: 'nightowl.example.com:30120', updated: 'ตัวอย่างข้อมูล' },
  { id: 4, name: 'THAI LEGACY RP', description: 'จริงจังกับบทบาท ใส่ใจรายละเอียด และคอมมูนิตี้ที่เติบโตไปด้วยกัน', category: 'Serious RP', tags: ['Serious', 'Community', 'Whitelist'], players: 64, maxPlayers: 128, rating: 4.6, reviews: 173, verified: true, image: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1200&q=85', address: 'legacy.example.com:30120', updated: 'ตัวอย่างข้อมูล' },
  { id: 5, name: 'SUNSET THAILAND', description: 'เมืองสบาย ๆ เล่นได้ทุกวัน พบเพื่อนใหม่และกิจกรรมสนุก ๆ', category: 'Casual RP', tags: ['Casual', 'Beginner', 'Events'], players: 51, maxPlayers: 128, rating: 4.5, reviews: 72, verified: false, image: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1200&q=85', address: 'sunset.example.com:30120', updated: 'ตัวอย่างข้อมูล' },
  { id: 6, name: 'ECLIPSE ROLEPLAY', description: 'อีกระดับของการสวมบทบาท พร้อมระบบเศรษฐกิจและเนื้อเรื่องเฉพาะเมือง', category: 'Serious RP', tags: ['Serious', 'Economy', 'Custom'], players: 38, maxPlayers: 100, rating: 4.4, reviews: 48, verified: true, image: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1200&q=85', address: 'eclipse.example.com:30120', updated: 'ตัวอย่างข้อมูล' },
]

const categories = ['ทั้งหมด', 'Serious RP', 'Semi Serious', 'Casual RP', 'Open World']
function ServerCard({ server, index, onDetails }: { server: ServerItem; index: number; onDetails: (server: ServerItem) => void }) {
  const [saved, setSaved] = useState(false)
  return <motion.article initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .05 }} className="group overflow-hidden rounded-2xl border border-white/[.08] bg-[#111722] transition hover:-translate-y-1 hover:border-blue-400/40 hover:shadow-[0_18px_55px_rgba(0,0,0,.3)]">
    <div className="relative h-40 overflow-hidden">
      <img src={server.image} alt="" className="h-full w-full object-cover opacity-65 transition duration-700 group-hover:scale-105 group-hover:opacity-80" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#111722] via-black/10 to-black/20" />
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
        <div className="flex items-center gap-3 text-xs text-slate-400"><span className="inline-flex items-center gap-1 text-amber-300"><Star size={13} fill="currentColor"/>{server.rating.toFixed(1)}</span><span>{server.reviews.toLocaleString('th-TH')} รีวิว</span></div>
        <span className="text-[11px] text-slate-500">ตัวอย่าง UI</span>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-300"><Users size={14} className="text-blue-400"/><b>{server.players}</b><span className="text-slate-500">/ {server.maxPlayers} ผู้เล่น</span></div>
        <button onClick={() => onDetails(server)} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-400">ดูรายละเอียด <ArrowUpRight size={14}/></button>
      </div>
    </div>
  </motion.article>
}

export default function App() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('ทั้งหมด')
  const [sort, setSort] = useState('แนะนำ')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [selectedServer, setSelectedServer] = useState<ServerItem | null>(null)
  const [showAuth, setShowAuth] = useState(false)
  const [showDashboard, setShowDashboard] = useState(false)
  const { user, profile, signOut } = useAuth()
  const { servers: liveServers, loading: serversLoading, error: serversError } = usePublicServers()
  const directoryServers = isSupabaseConfigured ? liveServers : sampleServers
  const filtered = useMemo(() => directoryServers.filter(s => (category === 'ทั้งหมด' || s.category === category) && (s.name + s.description + s.tags.join(' ')).toLowerCase().includes(query.toLowerCase())).sort((a,b) => sort === 'คะแนนสูงสุด' ? b.rating-a.rating : sort === 'ผู้เล่นมากสุด' ? b.players-a.players : Number(b.featured)-Number(a.featured)), [directoryServers, query, category, sort])
  return <div className="min-h-screen bg-[#0b0d12] text-slate-100">
    <div className="pointer-events-none fixed inset-0 bg-grid opacity-40" />
    <header className="sticky top-0 z-40 border-b border-white/[.07] bg-[#0b0d12]/85 backdrop-blur-xl">
      <div className="relative mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 lg:px-8">
        <a href="#" className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500 shadow-lg shadow-blue-500/20"><Gamepad2 size={22}/></div><div><p className="text-[15px] font-extrabold tracking-[.12em]">THAI <span className="text-blue-400">FIVEM</span> HUB</p><p className="text-[9px] tracking-[.22em] text-slate-500">THAILAND SERVER DIRECTORY</p></div></a>
        <nav className="hidden items-center gap-8 text-sm text-slate-400 md:flex"><a className="text-white transition hover:text-blue-300" href="#servers">ค้นหาเซิร์ฟเวอร์</a><a className="transition hover:text-white" href="#categories">หมวดหมู่</a><a className="transition hover:text-white" href="#about">เกี่ยวกับเรา</a></nav>
        <div className="hidden items-center gap-3 md:flex">{user ? <><span className="max-w-[150px] truncate text-xs text-slate-400">{profile?.display_name || user.email}</span><button onClick={() => setShowDashboard(true)} className="rounded-lg bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-400"><Plus size={15} className="mr-1 inline"/> จัดการเซิร์ฟเวอร์</button><button onClick={() => void signOut()} className="rounded-lg px-3 py-2 text-xs text-slate-400 hover:text-white">ออกจากระบบ</button></> : <><button onClick={() => setShowAuth(true)} className="rounded-lg px-4 py-2 text-sm text-slate-300 hover:text-white">เข้าสู่ระบบ</button><button onClick={() => setShowAuth(true)} className="rounded-lg bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/15 hover:bg-blue-400"><Plus size={15} className="mr-1 inline"/> เพิ่มเซิร์ฟเวอร์</button></>}</div>
        <button onClick={() => setMobileMenu(!mobileMenu)} className="rounded-lg border border-white/10 p-2 md:hidden">{mobileMenu ? <X/> : <Menu/>}</button>
        {mobileMenu && <div className="absolute left-0 right-0 top-[71px] border-b border-white/10 bg-[#101722] p-5 md:hidden"><a href="#servers" onClick={() => setMobileMenu(false)} className="block py-3 text-sm">ค้นหาเซิร์ฟเวอร์</a><a href="#categories" onClick={() => setMobileMenu(false)} className="block py-3 text-sm">หมวดหมู่</a><button onClick={() => {setMobileMenu(false); user ? setShowDashboard(true) : setShowAuth(true)}} className="mt-2 w-full rounded-lg bg-blue-500 py-3 text-sm font-semibold">{user ? "จัดการเซิร์ฟเวอร์" : "เข้าสู่ระบบ / เพิ่มเซิร์ฟเวอร์"}</button></div>}
      </div>
    </header>
    <main className="relative">
      <section className="relative overflow-hidden border-b border-white/[.06]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(37,99,235,.22),transparent_55%)]"/>
        <div className="absolute -right-32 top-8 h-96 w-96 rounded-full bg-blue-500/10 blur-[100px]"/>
        <div className="relative mx-auto max-w-7xl px-5 pb-16 pt-16 text-center sm:pt-24 lg:px-8 lg:pb-24">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/[.08] px-3 py-1.5 text-[11px] font-medium tracking-wide text-blue-300"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-400"/> THE HOME OF THAI FIVEM COMMUNITY</div>
          <h1 className="mx-auto max-w-4xl text-4xl font-bold leading-[1.2] tracking-tight sm:text-6xl lg:text-[68px]">ค้นหาเมืองที่ใช่<br/><span className="bg-gradient-to-r from-blue-300 via-blue-500 to-cyan-300 bg-clip-text text-transparent">เริ่มต้นเรื่องราวของคุณ</span></h1>
          <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">ศูนย์รวมเซิร์ฟเวอร์ FiveM ประเทศไทย เปรียบเทียบ ค้นพบเมืองใหม่<br className="hidden sm:block"/>และเลือกคอมมูนิตี้ที่เหมาะกับสไตล์การเล่นของคุณ</p>
          <div className="mx-auto mt-9 flex max-w-2xl flex-col gap-2 rounded-2xl border border-white/10 bg-[#111722]/90 p-2 shadow-2xl shadow-black/30 sm:flex-row">
            <div className="flex flex-1 items-center gap-3 px-3"><Search size={20} className="shrink-0 text-blue-400"/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="ค้นหาชื่อเซิร์ฟเวอร์, แนวการเล่น..." className="h-12 w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"/></div>
            <button onClick={() => document.getElementById('servers')?.scrollIntoView({behavior:'smooth'})} className="rounded-xl bg-blue-500 px-7 py-3 text-sm font-semibold text-white transition hover:bg-blue-400">ค้นหาเซิร์ฟเวอร์ <ArrowUpRight size={15} className="ml-1 inline"/></button>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-slate-500"><span>ยอดนิยม:</span>{['Serious RP','Whitelist','Beginner Friendly','Economy'].map(t => <button key={t} onClick={() => {setQuery(t);document.getElementById('servers')?.scrollIntoView({behavior:'smooth'})}} className="transition hover:text-blue-300">{t}</button>)}</div>
          <div className="mx-auto mt-14 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
            {[{icon:Server,value:'—',label:'เซิร์ฟเวอร์ทั้งหมด'},{icon:Users,value:'—',label:'ผู้เล่นออนไลน์'},{icon:ShieldCheck,value:'—',label:'เซิร์ฟเวอร์ยืนยันแล้ว'},{icon:Globe2,value:'TH',label:'โฟกัสประเทศไทย'}].map((s,i) => <div key={i} className="rounded-xl border border-white/[.07] bg-white/[.025] px-3 py-4"><s.icon size={17} className="mx-auto mb-2 text-blue-400"/><p className="text-xl font-bold">{s.value}</p><p className="mt-1 text-[10px] text-slate-500">{s.label}</p></div>)}
          </div>
          <p className="mt-4 text-[10px] text-amber-300/80">* สถิติจริงจะแสดงเมื่อเชื่อมต่อฐานข้อมูลและระบบตรวจสอบสถานะแล้ว</p>
        </div>
      </section>
      <section id="categories" className="mx-auto max-w-7xl px-5 pt-10 lg:px-8">
        <div className="mb-5 flex items-center justify-between"><div><p className="text-[10px] font-semibold tracking-[.22em] text-blue-400">EXPLORE BY STYLE</p><h2 className="mt-1 text-xl font-bold">เลือกสไตล์ที่คุณชอบ</h2></div><span className="hidden text-xs text-slate-500 sm:block">ค้นพบเมืองใหม่ในแบบของคุณ</span></div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[{name:'Serious RP',sub:'สวมบทบาทสมจริง',icon:ShieldCheck},{name:'Semi Serious',sub:'จริงจังแบบเป็นกันเอง',icon:Users},{name:'Casual RP',sub:'เล่นสบาย ๆ',icon:Heart},{name:'Open World',sub:'อิสระไร้ขีดจำกัด',icon:Globe2}].map((c,i)=><button onClick={()=>{setCategory(c.name);document.getElementById('servers')?.scrollIntoView({behavior:'smooth'})}} key={c.name} className="group flex items-center gap-3 rounded-xl border border-white/[.07] bg-[#111722] p-4 text-left transition hover:border-blue-400/40 hover:bg-blue-500/[.06]"><div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400 group-hover:bg-blue-500/20"><c.icon size={19}/></div><div className="min-w-0"><p className="text-sm font-semibold">{c.name}</p><p className="mt-0.5 text-[10px] text-slate-500">{c.sub}</p></div><ChevronRight size={15} className="ml-auto text-slate-600"/></button>)}
        </div>
      </section>
      <section id="servers" className="mx-auto max-w-7xl px-5 pb-20 pt-16 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-[10px] font-semibold tracking-[.22em] text-blue-400">DISCOVER YOUR NEXT CITY</p><h2 className="mt-1 text-2xl font-bold">เซิร์ฟเวอร์ที่น่าสนใจ</h2><p className="mt-2 text-xs text-slate-500">เลือกดูเซิร์ฟเวอร์ FiveM ที่ตรงกับสไตล์ของคุณ</p></div><div className="flex items-center gap-2">{!isSupabaseConfigured && <span className="rounded-lg border border-amber-400/20 bg-amber-400/[.06] px-2.5 py-2 text-[10px] text-amber-300">DEMO DATA</span>}<button className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#111722] px-3 py-2.5 text-xs text-slate-300"><SlidersHorizontal size={14}/> ตัวกรอง</button><label className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#111722] px-3 py-2.5 text-xs text-slate-300"><select value={sort} onChange={e=>setSort(e.target.value)} className="bg-transparent outline-none"><option className="bg-[#111722]">แนะนำ</option><option className="bg-[#111722]">คะแนนสูงสุด</option><option className="bg-[#111722]">ผู้เล่นมากสุด</option></select><ChevronDown size={13}/></label></div></div>
        <div className="mt-7 flex gap-2 overflow-x-auto pb-2">{categories.map(c=><button key={c} onClick={()=>setCategory(c)} className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-medium transition ${category===c?'bg-blue-500 text-white shadow-lg shadow-blue-500/15':'border border-white/[.07] bg-[#111722] text-slate-400 hover:text-white'}`}>{c}</button>)}</div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((s,i)=><ServerCard key={s.id} server={s} index={i} onDetails={setSelectedServer}/>)}</div>\n        {isSupabaseConfigured && serversLoading && <p className="py-12 text-center text-sm text-slate-400">กำลังโหลดเซิร์ฟเวอร์จากฐานข้อมูล…</p>}\n        {isSupabaseConfigured && serversError && <p role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">โหลดข้อมูลเซิร์ฟเวอร์ไม่สำเร็จ: {serversError}</p>}\n        {isSupabaseConfigured && !serversLoading && !serversError && filtered.length === 0 && <p className="py-12 text-center text-sm text-slate-400">ยังไม่มีเซิร์ฟเวอร์ที่เผยแพร่ในระบบ</p>}
        {!isSupabaseConfigured && filtered.length===0 && <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center"><Search size={28} className="mx-auto text-slate-600"/><p className="mt-3 text-sm text-slate-300">ไม่พบเซิร์ฟเวอร์ที่ตรงกับการค้นหา</p><button onClick={()=>{setQuery('');setCategory('ทั้งหมด')}} className="mt-3 text-xs text-blue-400">ล้างตัวกรอง</button></div>}
        <div className="mt-8 flex justify-center"><button className="rounded-xl border border-white/10 px-6 py-3 text-xs font-medium text-slate-300 transition hover:border-blue-400/40 hover:text-white">ดูเซิร์ฟเวอร์ทั้งหมด <ChevronRight size={14} className="ml-1 inline"/></button></div>
      </section>
      <section id="about" className="border-y border-white/[.06] bg-[#0e131c]"><div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-5 py-12 text-center sm:flex-row sm:text-left lg:px-8"><div><div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-blue-400"><Zap size={14}/> FOR SERVER OWNERS</div><h2 className="mt-2 text-2xl font-bold">มีเซิร์ฟเวอร์ FiveM เป็นของคุณเอง?</h2><p className="mt-2 max-w-xl text-sm text-slate-400">เพิ่มเมืองของคุณเข้าสู่ไดเรกทอรี ให้ผู้เล่นค้นพบและเติบโตไปพร้อมกับคอมมูนิตี้</p></div><button onClick={() => user ? setShowDashboard(true) : setShowAuth(true)} className="shrink-0 rounded-xl bg-blue-500 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-400">{user ? "จัดการเซิร์ฟเวอร์" : "ลงทะเบียนเซิร์ฟเวอร์"} <ArrowUpRight size={15} className="ml-1 inline"/></button></div></section>
    </main>
    {selectedServer && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={() => setSelectedServer(null)}>
      <div role="dialog" aria-modal="true" aria-label={selectedServer.name} onClick={e => e.stopPropagation()} className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-[#111722] shadow-2xl">
        <div className="relative h-44"><img src={selectedServer.image} alt="" className="h-full w-full object-cover opacity-60"/><div className="absolute inset-0 bg-gradient-to-t from-[#111722] to-transparent"/><button onClick={() => setSelectedServer(null)} aria-label="ปิด" className="absolute right-3 top-3 rounded-full bg-black/50 p-2"><X size={18}/></button><h2 className="absolute bottom-4 left-5 text-2xl font-bold">{selectedServer.name}</h2></div>
        <div className="p-5">{!isSupabaseConfigured && <span className="rounded-md border border-amber-400/20 bg-amber-400/[.06] px-2 py-1 text-[10px] font-semibold text-amber-300">DEMO SERVER PROFILE</span>}<p className="mt-4 text-sm leading-7 text-slate-300">{selectedServer.description}</p><div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-lg bg-white/[.04] p-3"><p className="text-[10px] text-slate-500">ประเภทเซิร์ฟเวอร์</p><p className="mt-1 text-sm font-semibold">{selectedServer.category}</p></div><div className="rounded-lg bg-white/[.04] p-3"><p className="text-[10px] text-slate-500">คะแนนตัวอย่าง</p><p className="mt-1 text-sm font-semibold text-amber-300">★ {selectedServer.rating.toFixed(1)} / 5</p></div></div>{!isSupabaseConfigured && <p className="mt-4 text-xs leading-6 text-slate-500">ข้อมูลนี้เป็นข้อมูลตัวอย่างเพื่อแสดงรูปแบบหน้าโปรไฟล์ ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์จริงหรือระบบตรวจสอบ Cfx.re</p>}<button onClick={() => setSelectedServer(null)} className="mt-4 w-full rounded-lg bg-blue-500 py-3 text-sm font-semibold hover:bg-blue-400">ปิดรายละเอียด</button></div>
      </div>
    </div>}
    {showAuth && <AuthModal onClose={() => setShowAuth(false)}/>}
    {showDashboard && user && <OwnerDashboard userId={user.id} onClose={() => setShowDashboard(false)}/>}
    <footer className="relative mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-7 text-center sm:flex-row sm:text-left lg:px-8"><div className="flex items-center gap-2"><Gamepad2 size={18} className="text-blue-400"/><span className="text-xs font-bold tracking-widest">THAI FIVEM HUB</span></div><p className="text-[10px] text-slate-600">© {new Date().getFullYear()} THAI FIVEM HUB. Community-driven FiveM directory.</p><p className="text-[10px] text-slate-600">ไม่เกี่ยวข้องหรือได้รับการรับรองจาก Cfx.re / Rockstar Games</p></footer>
  </div>
}
