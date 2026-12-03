import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { LogIn, Zap } from 'lucide-react'
import { useAuth } from '../lib/authContext'

export default function Login() {
  const { session, profil, memuat, signIn, signOut } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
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
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60">
          <h1 className="text-lg font-extrabold text-navy-900">ElectraLearn</h1>
          <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">{pesan}</p>
          <button
            onClick={signOut}
            className="mt-4 text-xs font-bold text-brand-600"
          >
            Keluar
          </button>
        </div>
      </div>
    )
  }

  const masuk = async (event) => {
    event.preventDefault()
    setError('')
    setMemproses(true)
    const { error: gagal } = await signIn(username, password)
    setMemproses(false)
    if (gagal) {
      setError('Username atau password salah. Pastikan akun sudah ditambahkan admin.')
      return
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-cyan-400 text-white">
            <Zap size={22} fill="currentColor" />
          </span>
          <div>
            <h1 className="text-lg font-extrabold text-navy-900">Masuk ElectraLearn</h1>
            <p className="text-[11px] text-slate-500">Gunakan NIS untuk siswa.</p>
          </div>
        </div>

        {error && (
          <p className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">{error}</p>
        )}

        <form onSubmit={masuk} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-xs font-bold text-slate-600">Username / NIS</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-brand-400 focus:bg-white"
              placeholder="NIS atau admin"
              required
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-slate-600">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-brand-400 focus:bg-white"
              required
            />
          </label>
          <button
            type="submit"
            disabled={memproses}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            <LogIn size={16} /> {memproses ? 'Memeriksa…' : 'Masuk'}
          </button>
        </form>
      </div>
    </div>
  )
}
