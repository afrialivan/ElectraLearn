import { useEffect, useState } from 'react'
import { supabase } from './supabase'

/** Spektrum diambil dari Supabase, bukan dari source code. */
export function useSpektrum() {
  const [spektrum, setSpektrum] = useState([])
  const [memuat, setMuat] = useState(true)

  useEffect(() => {
    if (!supabase) {
      setMuat(false)
      return
    }
    let aktif = true

    const jalankan = async () => {
      const { data, error } = await supabase
        .from('spektrum')
        .select('*')
        .order('urutan', { ascending: true })
      if (!aktif) return
      if (error) console.warn('Gagal memuat spektrum dari Supabase:', error)
      setSpektrum(
        (data ?? []).map((s) => ({
          ...s,
          manfaat: Array.isArray(s.manfaat) ? s.manfaat : [],
          contoh: Array.isArray(s.contoh) ? s.contoh : [],
        })),
      )
      setMuat(false)
    }

    void jalankan().catch((err) => {
      console.warn('Gagal memuat spektrum dari Supabase:', err)
      if (aktif) setMuat(false)
    })
    return () => { aktif = false }
  }, [])

  return { spektrum, memuat }
}
