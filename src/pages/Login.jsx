import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  Bot,
  Eye,
  EyeOff,
  GraduationCap,
  LogIn,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react'
import { useAuth } from '../lib/authContext'

const FITUR = [
  {
    icon: BookOpen,
    judul: 'Materi terstruktur',
    teks: 'Ringkasan gelombang elektromagnetik yang mudah diikuti.',
  },
  {
    icon: Bot,
    judul: 'Tutor AI',
    teks: 'Tanya jawab dan petunjuk soal secara bertahap.',
  },
  {
    icon: Trophy,
    judul: 'Latihan & progres',
    teks: 'Kerjakan latihan dan pantau hasil belajarmu.',
  },
]

function LatarLogin({ children }) {
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <aside className="relative hidden overflow-hidden border-r border-white/10 bg-navy-950 px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div className="absolute inset-0 bg-hero-grid opacity-60" style={{ backgroundSize: '38px 38px' }} />
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="absolute -bottom-24 -left-16 h-80 w-80 rounded-full bg-cyan-400/10 blur-3xl" />

        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-cyan-400 text-white shadow-lg shadow-brand-500/25">
              <Zap size={24} fill="currentColor" />
            </span>
            <div>
              <p className="text-sm font-extrabold tracking-tight">ElectraLearn</p>
              <p className="text-[11px] text-cyan-200/70">Fisika gelombang elektromagnetik</p>
            </div>
          </div>

          <div className="mt-20 max-w-md">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-white/5 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-200">
              <Sparkles size={12} /> Ruang belajar
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">
              Masuk ke ruang belajar
            </h1>
            <p className="mt-4 text-sm leading-6 text-slate-300">
              Pilih peranmu untuk melanjutkan. Materi, latihan, dan tutor AI siap membantu belajar fisika dengan lebih terarah.
            </p>
          </div>
        </div>

        <div className="relative mt-12 space-y-3">
          {FITUR.map(({ icon: Icon, judul, teks }) => (
            <div
              key={judul}
              className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-500/15 text-cyan-200">
                <Icon size={17} />
              </span>
              <div>
                <p className="text-xs font-extrabold text-white">{judul}</p>
                <p className="mt-0.5 text-[11px] leading-5 text-slate-400">{teks}</p>
              </div>
            </div>
          ))}
        </div>

        <p className="relative mt-8 text-[10px] text-slate-500">
          © {new Date().getFullYear()} ElectraLearn. Fokus gelombang elektromagnetik.
        </p>
      </aside>

      <main className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-6 lg:px-10">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-cyan-400 text-white shadow-lg shadow-brand-500/20">
              <Zap size={21} fill="currentColor" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-navy-900">ElectraLearn</p>
              <p className="text-[10px] text-slate-500">Fisika gelombang elektromagnetik</p>
            </div>
          </div>

          {children}

          <p className="mt-4 text-center text-[10px] text-slate-400">
            © {new Date().getFullYear()} ElectraLearn
          </p>
        </div>
      </main>
    </div>
  )
}

export default function Login() {
  const { session, profil, memuat, signIn, signOut } = useAuth()
  const navigate = useNavigate()
  const [peran, setPeran] = useState('murid')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [lihatPassword, setLihatPassword] = useState(false)
  const [error, setError] = useState('')
  const [memproses, setMemproses] = useState(false)

  useEffect(() => {
    if (session && profil?.aktif) {
      navigate(profil.role === 'admin' ? '/admin' : '/dashboard', { replace: true })
    }
  }, [session, profil, navigate])

  if (!memuat && session && profil?.aktif) {
    return <Navigate to={profil.role === 'admin' ? '/admin' : '/dashboard'} replace />
  }

  if (!memuat && session && (!profil || !profil.aktif)) {
    const pesan = profil
      ? 'Akun ini sudah dinonaktifkan admin.'
      : 'Akun ini belum punya profil di database. Hubungi admin atau jalankan SQL profil di Supabase.'

    return (
      <LatarLogin>
        <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-8">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-600">
            <ShieldAlert size={22} />
          </span>
          <h1 className="mt-4 text-xl font-extrabold text-navy-900">Akun belum bisa dipakai</h1>
          <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-xs font-semibold leading-5 text-amber-800">
            {pesan}
          </p>
          <button
            onClick={signOut}
            className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-navy-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-navy-800"
          >
            Keluar
          </button>
        </div>
      </LatarLogin>
    )
  }

  const info = peran === 'murid'
    ? {
        label: 'Username / NIS',
        placeholder: 'Masukkan NIS',
        petunjuk: 'Gunakan NIS yang diberikan admin.',
      }
    : {
        label: 'Username admin',
        placeholder: 'Masukkan username admin',
        petunjuk: 'Gunakan akun admin yang diberikan.',
      }

  const gantiPeran = (nilai) => {
    setPeran(nilai)
    setError('')
  }

  const masuk = async (event) => {
    event.preventDefault()
    setError('')
    setMemproses(true)
    try {
      const { error: gagal } = await signIn(username.trim(), password)
      if (gagal) {
        setError('Username atau password salah. Pastikan akun sudah ditambahkan admin.')
      }
    } catch {
      setError('Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.')
    } finally {
      setMemproses(false)
    }
  }

  return (
    <LatarLogin>
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-brand-600">
            Selamat datang
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-navy-900">
            Masuk ke akunmu
          </h1>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Pilih peran, lalu masukkan username/NIS dan password.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => gantiPeran('murid')}
            aria-pressed={peran === 'murid'}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-extrabold transition ${
              peran === 'murid'
                ? 'bg-white text-navy-900 shadow-sm'
                : 'text-slate-500 hover:text-navy-800'
            }`}
          >
            <GraduationCap size={15} /> Login Murid
          </button>
          <button
            type="button"
            onClick={() => gantiPeran('admin')}
            aria-pressed={peran === 'admin'}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-extrabold transition ${
              peran === 'admin'
                ? 'bg-white text-navy-900 shadow-sm'
                : 'text-slate-500 hover:text-navy-800'
            }`}
          >
            <ShieldCheck size={15} /> Login Guru
          </button>
        </div>

        {error && (
          <p className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-xs font-semibold leading-5 text-rose-700">
            {error}
          </p>
        )}

        <form onSubmit={masuk} className="mt-5 space-y-4">
          <label className="block">
            <span className="text-xs font-bold text-slate-600">{info.label}</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-navy-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100"
              placeholder={info.placeholder}
              required
            />
            <span className="mt-1.5 block text-[10px] text-slate-400">{info.petunjuk}</span>
          </label>

          <label className="block">
            <span className="text-xs font-bold text-slate-600">Password</span>
            <div className="relative mt-1.5">
              <input
                type={lihatPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-11 text-sm text-navy-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100"
                placeholder="Masukkan password"
                required
              />
              <button
                type="button"
                onClick={() => setLihatPassword((nilai) => !nilai)}
                className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                aria-label={lihatPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                {lihatPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <button
            type="submit"
            disabled={memproses}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-700 disabled:opacity-60"
          >
            <LogIn size={16} /> {memproses ? 'Memeriksa…' : 'Masuk'}
          </button>
        </form>

        <p className="mt-4 text-center text-[10px] leading-5 text-slate-400">
          Hak akses mengikuti akun yang dipakai. Lupa password? Hubungi admin.
        </p>
      </div>
    </LatarLogin>
  )
}
