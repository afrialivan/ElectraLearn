import { useEffect, useState } from 'react'
import { supabase } from './supabase'

/** Bank soal dibaca langsung dari Supabase. */
export function useSoal() {
  const [soal, setSoal] = useState([])
  const [memuat, setMuat] = useState(true)

  useEffect(() => {
    if (!supabase) {
      setMuat(false)
      return
    }
    let aktif = true

    const jalankan = async () => {
      const { data, error } = await supabase
        .from('soal')
        .select('id,jenis,data,urutan,aktif')
        .eq('aktif', true)
        .order('urutan', { ascending: true })
      if (!aktif) return
      if (error) console.warn('Gagal memuat soal dari Supabase:', error)
      setSoal(
        (data ?? [])
          .filter((s) => s.data && typeof s.data === 'object')
          .map((s) => ({ ...s, data: s.data })),
      )
      setMuat(false)
    }

    void jalankan().catch((err) => {
      console.warn('Gagal memuat soal dari Supabase:', err)
      if (aktif) setMuat(false)
    })
    return () => { aktif = false }
  }, [])

  return { soal, memuat }
}
