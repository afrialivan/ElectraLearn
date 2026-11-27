import {
  ArrowRight,
  BookOpen,
  Bot,
  ClipboardList,
  Play,
  SlidersHorizontal,
  Sparkles,
  Waves,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import WaveViz from '../components/WaveViz'
import { Card } from '../components/ui'
import { useMateri } from '../lib/materiContext'

const AKSI = [
  { to: '/materi', label: 'Materi', icon: BookOpen, desc: 'Belajar konsep bertahap', tone: 'from-brand-500 to-brand-600' },
  { to: '/simulasi', label: 'Simulasi', icon: SlidersHorizontal, desc: 'Geser frekuensi, lihat hasilnya', tone: 'from-cyan-400 to-brand-500' },
  { to: '/latihan', label: 'Latihan Soal', icon: ClipboardList, desc: 'Uji pemahamanmu', tone: 'from-violet-500 to-brand-600' },
  { to: '/tanya-ai', label: 'Tanya AI', icon: Bot, desc: 'Tutor yang siap membantu', tone: 'from-emerald-400 to-cyan-500' },
]

export default function Beranda() {
  const { totalMateri } = useMateri()
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-navy-900 px-6 py-10 text-white shadow-card sm:px-10 sm:py-14">
        <div className="absolute inset-0 bg-hero-grid bg-[size:36px_36px] opacity-60" />
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-cyan-400/10 blur-3xl" />

        <div className="relative grid items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
          <div className="animasi-muncul">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1.5 text-xs font-bold text-cyan-200">
              <Sparkles size={14} /> Media pembelajaran Fisika SMA Kelas XII
            </span>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl">
              Explore Electromagnetic Waves{' '}
              <span className="bg-gradient-to-r from-cyan-300 to-brand-300 bg-clip-text text-transparent">
                with AI
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-brand-100/90 sm:text-base">
              ElectraLearn adalah media pembelajaran interaktif untuk memahami gelombang
              elektromagnetik lewat materi visual, simulasi langsung, latihan soal, dan
              pendamping AI yang siap menjelaskan konsep langkah demi langkah.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-extrabold text-navy-950 shadow-lg shadow-cyan-400/20 transition hover:bg-cyan-300"
              >
                <Play size={17} fill="currentColor" /> Mulai Belajar <ArrowRight size={16} />
              </Link>
              <Link
                to="/materi"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-bold text-white ring-1 ring-white/20 transition hover:bg-white/20"
              >
                <BookOpen size={17} /> Lihat Materi
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap gap-5 text-xs font-semibold text-brand-200">
              <span className="flex items-center gap-1.5"><Waves size={15} /> {totalMateri} submateri</span>
              <span className="flex items-center gap-1.5"><SlidersHorizontal size={15} /> Simulasi real-time</span>
              <span className="flex items-center gap-1.5"><Bot size={15} /> Tutor AI</span>
            </div>
          </div>

          <div className="animasi-melayang rounded-2xl border border-white/15 bg-white/10 p-4 shadow-2xl backdrop-blur-sm">
            <div className="mb-3 flex items-center justify-between px-1">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-200">
                  Live Simulation
                </p>
                <p className="mt-1 text-sm font-extrabold">Medan listrik & medan magnet</p>
              </div>
              <span className="rounded-full bg-emerald-400/15 px-2.5 py-1 text-[10px] font-bold text-emerald-200">
                BERGERAK
              </span>
            </div>
            <WaveViz frekuensi={5e14} className="rounded-xl" />
            <div className="mt-3 flex items-center justify-between px-1 text-[11px] text-brand-100">
              <span>c = f × λ</span>
              <span>λ = 600 nm · cahaya merah</span>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-navy-900">Mau mulai dari mana?</h2>
            <p className="text-sm text-slate-500">Pilih jalur belajar yang paling kamu suka.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AKSI.map(({ to, label, icon: Icon, desc, tone }) => (
            <Link key={to} to={to} className="group">
              <Card className="h-full p-5 transition-all duration-200 group-hover:-translate-y-1 group-hover:border-brand-300 group-hover:shadow-xl">
                <span className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br ${tone} text-white shadow-md`}>
                  <Icon size={20} />
                </span>
                <h3 className="mt-4 text-sm font-extrabold text-navy-900">{label}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{desc}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand-600 group-hover:gap-2">
                  Buka <ArrowRight size={13} />
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          { n: '01', t: 'Pahami konsepnya', d: 'Materi visual dan diagram yang runtut dari pengertian hingga dampak.' },
          { n: '02', t: 'Eksperimen sendiri', d: 'Geser slider frekuensi dan amati langsung perubahan panjang gelombang.' },
          { n: '03', t: 'Latih dan tanya AI', d: 'Kerjakan soal, minta feedback essay, lalu diskusikan dengan tutor AI.' },
        ].map((langkah) => (
          <Card key={langkah.n} className="relative overflow-hidden p-5">
            <span className="absolute -right-2 -top-4 text-6xl font-extrabold text-brand-50">{langkah.n}</span>
            <h3 className="relative text-sm font-extrabold text-navy-900">{langkah.t}</h3>
            <p className="relative mt-2 text-xs leading-relaxed text-slate-500">{langkah.d}</p>
          </Card>
        ))}
      </section>
    </div>
  )
}
