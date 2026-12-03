import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './authContext'

const PreviewContext = createContext(null)

export function PreviewProvider({ children }) {
  const { profil } = useAuth()
  const [preview, setPreview] = useState(false)

  useEffect(() => {
    if (profil?.role !== 'admin') setPreview(false)
  }, [profil?.role])

  const mulaiPreview = useCallback(() => {
    if (profil?.role === 'admin') setPreview(true)
  }, [profil?.role])

  const keluarPreview = useCallback(() => setPreview(false), [])

  const nilai = useMemo(
    () => ({ preview, mulaiPreview, keluarPreview }),
    [preview, mulaiPreview, keluarPreview],
  )

  return <PreviewContext.Provider value={nilai}>{children}</PreviewContext.Provider>
}

export function usePreview() {
  const konteks = useContext(PreviewContext)
  if (!konteks) throw new Error('usePreview harus dipakai di dalam PreviewProvider')
  return konteks
}
