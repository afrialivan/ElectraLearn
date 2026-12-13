import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/authContext'
import { usePreview } from '../lib/previewContext'
import {
  Atom,
  BookOpen,
  Bot,
  ChartNoAxesCombined,
  ClipboardList,
  Eye,
  House,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Play,
  Radio,
  SlidersHorizontal,
  Users,
  X,
  Zap,
} from 'lucide-react'

const MENU_SISWA = [
  { to: '/', label: 'Beranda', icon: House, akhir: true },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/materi', label: 'Materi', icon: BookOpen },
  { to: '/spektrum', label: 'Spektrum', icon: Radio },
  { to: '/simulasi', label: 'Simulasi', icon: SlidersHorizontal },
  { to: '/latihan', label: 'Latihan Soal', icon: ClipboardList },
  { to: '/tanya-ai', label: 'Tanya AI', icon: Bot },
  { to: '/progress', label: 'Progress Belajar', icon: ChartNoAxesCombined },
]

const MENU_ADMIN = [
  { to: '/admin', label: 'Siswa', icon: Users, tab: 'siswa' },
  { to: '/admin?tab=materi', label: 'Materi', icon: BookOpen, tab: 'materi' },
  { to: '/admin?tab=soal', label: 'Bank Soal', icon: ClipboardList, tab: 'soal' },
  { to: '/admin?tab=sesi', label: 'Sesi', icon: Play, tab: 'sesi' },
  { to: '/admin?tab=hasil', label: 'Hasil', icon: ChartNoAxesCombined, tab: 'hasil' },
  { to: '/admin?tab=pengaturan', label: 'Pengaturan', icon: KeyRound, tab: 'pengaturan' },
]

export default function Layout() {
  const [buka, setBuka] = useState(false)
  const lokasi = useLocation()
  const navigate = useNavigate()
  const { profil, signOut } = useAuth()
  const { preview, mulaiPreview, keluarPreview } = usePreview()
  const isAdmin = profil?.role === 'admin'
  const diAdmin = lokasi.pathname.startsWith('/admin')
  const previewSiswa = isAdmin && preview && !diAdmin
  const admin = isAdmin && !previewSiswa
  const menu = admin ? MENU_ADMIN : MENU_SISWA
  const beranda = admin ? '/admin' : '/'

  const tabAktif = new URLSearchParams(lokasi.search).get('tab') || 'siswa'
  const judulSekarang = admin
    ? (MENU_ADMIN.find((m) => m.tab === tabAktif)?.label ?? 'Dashboard Admin')
    : (menu.find((m) => (m.akhir ? lokasi.pathname === '/' : lokasi.pathname.startsWith(m.to)))
        ?.label ?? 'ElectraLearn')

  const isiSidebar = (
    <div className="flex h-full flex-col">
      <Link
        to={beranda}
        onClick={() => setBuka(false)}
        className="flex items-center gap-3 px-6 py-6"
      >
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-cyan-400 text-white shadow-lg shadow-brand-600/30">
          <Zap size={24} fill="currentColor" />
        </span>
        <span>
          <span className="block text-lg font-extrabold leading-none tracking-tight text-white">
            Electra<span className="text-cyan-300">Learn</span>
          </span>
          <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-200">
            Fisika Kelas XII
          </span>
        </span>
      </Link>

      <nav className="scrollbar-tipis flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        <p className="px-3 pb-2 pt-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-brand-300/70">
          {admin ? 'Menu Admin' : 'Menu Pembelajaran'}
        </p>
        {menu.map(({ to, label, icon: Icon, akhir, tab }) => {
          const menuAktif = admin ? tab === tabAktif : null
          return (
            <NavLink
              key={to}
              to={to}
              end={akhir}
              onClick={() => setBuka(false)}
              className={({ isActive }) => {
                const nyala = admin ? menuAktif : isActive
                return `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                  nyala
                    ? 'bg-brand-600 text-white shadow-lg shadow-brand-950/30'
                    : 'text-brand-100/80 hover:bg-white/10 hover:text-white'
                }`
              }}
            >
              {({ isActive }) => {
                const nyala = admin ? menuAktif : isActive
                return (
                  <>
                    <Icon size={18} className={nyala ? 'text-cyan-200' : 'text-brand-300'} />
                    <span className="flex-1">{label}</span>
                    {nyala && <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />}
                  </>
                )
              }}
            </NavLink>
          )
        })}
      </nav>

      <div className="border-t border-white/10 px-5 py-4">
        {profil?.role === 'admin' && (
          <button
            onClick={() => {
              if (preview) {
                keluarPreview()
                navigate('/admin')
              } else {
                mulaiPreview()
                navigate('/')
              }
              setBuka(false)
            }}
            className={`mb-3 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
              preview
                ? 'bg-amber-500 text-white shadow-lg shadow-amber-950/30'
                : 'bg-white/10 text-cyan-200 hover:bg-white/15 hover:text-white'
            }`}
          >
            <Eye size={18} />
            <span className="flex-1 text-left">{preview ? 'Keluar Preview' : 'Preview Siswa'}</span>
          </button>
        )}
        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-cyan-400/15 text-cyan-200">
            <Atom size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-white">{profil?.nama || profil?.username || 'Siswa'}</p>
            <p className="truncate text-[10px] text-brand-200">
              {previewSiswa ? 'Pratinjau Siswa' : isAdmin ? 'Administrator' : profil?.kelas || 'Siswa'}
            </p>
          </div>
          <button onClick={signOut} className="rounded-lg p-2 text-cyan-200 hover:bg-white/10" aria-label="Keluar">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-navy-900 lg:block">{isiSidebar}</aside>

      {buka && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm"
            aria-label="Tutup menu"
            onClick={() => setBuka(false)}
          />
          <aside className="relative h-full w-72 max-w-[85vw] bg-navy-900 shadow-2xl">{isiSidebar}</aside>
          <button
            className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-white"
            onClick={() => setBuka(false)}
            aria-label="Tutup"
          >
            <X size={20} />
          </button>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur-md sm:px-7">
          <button
            className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-700 lg:hidden"
            onClick={() => setBuka(true)}
            aria-label="Buka menu"
          >
            <Menu size={20} />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold text-navy-900">{judulSekarang}</p>
            <p className="hidden text-[11px] text-slate-500 sm:block">
              Explore Electromagnetic Waves with AI
            </p>
          </div>
          {!admin && (
            <Link
              to="/tanya-ai"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-3 py-2 text-xs font-bold text-white shadow-lg shadow-brand-600/20 transition hover:brightness-110 sm:px-4"
            >
              <Bot size={16} />
              <span className="hidden sm:inline">Tanya AI</span>
            </Link>
          )}
          <button
            onClick={signOut}
            className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-600 lg:hidden"
            aria-label="Keluar"
          >
            <LogOut size={16} />
          </button>
        </header>

        {previewSiswa && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 sm:px-7">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2">
              <Eye size={16} className="text-amber-600" />
              <p className="flex-1 text-xs font-bold text-amber-800">
                Mode pratinjau siswa. Progres, jawaban, dan kuota AI tidak disimpan.
              </p>
              <button
                onClick={() => {
                  keluarPreview()
                  navigate('/admin')
                }}
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-amber-700"
              >
                Keluar Preview
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto max-w-7xl px-4 py-7 sm:px-7 sm:py-9">{<Outlet />}</main>

        <footer className="border-t border-slate-200 px-7 py-6 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} ElectraLearn · Media pembelajaran fisika interaktif untuk siswa SMA
        </footer>
      </div>
    </div>
  )
}
