import { Navigate } from 'react-router-dom'
import { useAuth } from '../lib/authContext'
import { usePreview } from '../lib/previewContext'

export function RequireAuth({ children }) {
  const { session, profil, memuat, signOut } = useAuth()

  if (memuat) return <div className="p-10 text-center text-sm text-slate-500">Memuat sesi…</div>
  if (!session) return <Navigate to="/login" replace />

  if (!profil || !profil.aktif) {
    return (
      <div className="mx-auto max-w-md p-10 text-center">
        <p className="text-sm font-bold text-navy-900">
          {profil ? 'Akun Anda sudah dinonaktifkan admin.' : 'Profil akun belum tersedia.'}
        </p>
        <p className="mt-2 text-xs text-slate-500">Hubungi admin agar akun Anda bisa dipakai.</p>
        <button onClick={signOut} className="mt-4 text-xs font-bold text-brand-600">Keluar</button>
      </div>
    )
  }

  return children
}

export function RequireAdmin({ children }) {
  const { profil } = useAuth()
  if (profil?.role !== 'admin') return <Navigate to="/dashboard" replace />
  return children
}

export function RequireStudent({ children }) {
  const { profil } = useAuth()
  const { preview } = usePreview()
  if (profil?.role === 'admin' && !preview) return <Navigate to="/admin" replace />
  return children
}
