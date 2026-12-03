import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'

const AuthContext = createContext(null)
const DOMAIN = 'electralearn.local'

const emailDariUsername = (username) => {
  const bersih = String(username ?? '').trim().toLowerCase()
  return bersih.includes('@') ? bersih : `${bersih}@${DOMAIN}`
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profil, setProfil] = useState(null)
  const [memuat, setMuat] = useState(Boolean(supabase))

  useEffect(() => {
    if (!supabase) return
    let aktif = true
    supabase.auth.getSession().then(({ data }) => {
      if (aktif) setSession(data.session)
    })
    const { data: pendengar } = supabase.auth.onAuthStateChange((_event, sesi) => {
      if (aktif) setSession(sesi)
    })
    return () => {
      aktif = false
      pendengar.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    let aktif = true
    if (!session?.user) {
      setProfil(null)
      setMuat(false)
      return
    }
    supabase
      .from('profiles')
      .select('id,username,role,nama,kelas,aktif')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!aktif) return
        if (error) console.warn('Gagal memuat profil:', error)
        setProfil(data ?? null)
        setMuat(false)
      })
    return () => { aktif = false }
  }, [session?.user?.id])

  const signIn = useCallback(async (username, password) => {
    if (!supabase) return { error: new Error('Supabase belum dikonfigurasi.') }
    return supabase.auth.signInWithPassword({
      email: emailDariUsername(username),
      password,
    })
  }, [])

  const signOut = useCallback(async () => {
    if (!supabase) return
    await supabase.auth.signOut()
  }, [])

  const changePassword = useCallback(async (passwordLama, passwordBaru) => {
    if (!supabase) return { error: new Error('Supabase belum dikonfigurasi.') }
    return supabase.auth.updateUser({
      password: passwordBaru,
      current_password: passwordLama,
    })
  }, [])

  const nilai = useMemo(
    () => ({ session, profil, memuat, signIn, signOut, changePassword }),
    [session, profil, memuat, signIn, signOut, changePassword],
  )

  return <AuthContext.Provider value={nilai}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const konteks = useContext(AuthContext)
  if (!konteks) throw new Error('useAuth harus dipakai di dalam AuthProvider')
  return konteks
}
