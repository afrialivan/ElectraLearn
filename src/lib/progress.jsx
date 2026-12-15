import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './authContext'
import { useMateri } from './materiContext'
import { usePreview } from './previewContext'
import { hitungNilaiSkor } from './skor'
import { supabase } from './supabase'

const AWAL = {
  materiDibaca: [],
  simulasiDipakai: 0,
  soalDikerjakan: 0,
  skor: [],
  aktivitas: [],
}

const ProgressContext = createContext(null)

function dariBaris(baris) {
  return {
    materiDibaca: baris.materi_dibaca ?? [],
    simulasiDipakai: baris.simulasi_dipakai ?? 0,
    soalDikerjakan: baris.soal_dikerjakan ?? 0,
    skor: baris.skor ?? [],
    aktivitas: baris.aktivitas ?? [],
  }
}

async function simpanKeSupabase(data, userId) {
  if (!supabase || !userId) return
  const { error } = await supabase.from('progress').upsert(
    {
      user_id: userId,
      materi_dibaca: data.materiDibaca ?? [],
      simulasi_dipakai: data.simulasiDipakai ?? 0,
      soal_dikerjakan: data.soalDikerjakan ?? 0,
      skor: data.skor ?? [],
      aktivitas: data.aktivitas ?? [],
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  )
  if (error) throw error
}

export function ProgressProvider({ children }) {
  const [data, setData] = useState(() => ({ ...AWAL }))
  const [siap, setSiap] = useState(!supabase)
  const { session } = useAuth()
  const { preview } = usePreview()
  const userId = session?.user?.id
  const { daftarMateri } = useMateri()

  useEffect(() => {
    if (preview) {
      setData({ ...AWAL })
      setSiap(false)
      return
    }
    if (!supabase) return
    if (!userId) {
      setSiap(false)
      return
    }
    let aktif = true
    setSiap(false)
    supabase
      .from('progress')
      .select('materi_dibaca,simulasi_dipakai,soal_dikerjakan,skor,aktivitas')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data: baris, error }) => {
        if (error) {
          console.warn('Gagal memuat progres dari Supabase:', error)
        } else if (baris && aktif) {
          setData(dariBaris(baris))
        }
        if (aktif) setSiap(true)
      })
      .catch((err) => {
        console.warn('Gagal memuat progres dari Supabase:', err)
        if (aktif) setSiap(true)
      })
    return () => { aktif = false }
  }, [userId, preview])

  useEffect(() => {
    if (!siap || !userId || preview) return
    void simpanKeSupabase(data, userId).catch((err) => {
      console.warn('Gagal menyinkronkan progres ke Supabase:', err)
    })
  }, [data, siap, userId, preview])

  const catat = useCallback((jenis, detail) => {
    if (preview) return
    setData((prev) => ({
      ...prev,
      aktivitas: [
        {
          id: `${Date.now()}-${Math.random()}`,
          jenis,
          detail,
          waktu: new Date().toISOString(),
        },
        ...prev.aktivitas,
      ].slice(0, 40),
    }))
  }, [preview])

  const tandaiMateri = useCallback(
    (id, judul) => {
      if (preview || data.materiDibaca.includes(id)) return
      setData((prev) => ({ ...prev, materiDibaca: [...prev.materiDibaca, id] }))
      catat('materi', `Membaca materi: ${judul}`)
    },
    [catat, data.materiDibaca, preview],
  )

  const catatSimulasi = useCallback(() => {
    if (preview) return
    setData((prev) => ({ ...prev, simulasiDipakai: prev.simulasiDipakai + 1 }))
    catat('simulasi', 'Menggunakan simulasi gelombang elektromagnetik')
  }, [catat, preview])

  const catatSoal = useCallback((jumlah) => {
    if (preview) return
    setData((prev) => ({ ...prev, soalDikerjakan: prev.soalDikerjakan + jumlah }))
    catat('latihan', `Mengerjakan ${jumlah} soal`)
  }, [catat, preview])

  const simpanSkor = useCallback(
    (masukan) => {
      if (preview) return
      setData((prev) => ({
        ...prev,
        skor: [...prev.skor, { ...masukan, waktu: new Date().toISOString() }].slice(-30),
      }))
      catat('skor', `Menyimpan nilai ${hitungNilaiSkor(masukan)}`)
    },
    [catat, preview],
  )

  const resetProgress = useCallback(() => {
    if (preview) return
    setData(AWAL)
  }, [preview])

  // Materi yang sudah dihapus tidak boleh ikut dihitung.
  const materiDibacaValid = useMemo(
    () => data.materiDibaca.filter((id) => daftarMateri.some((m) => m.id === id)),
    [data.materiDibaca, daftarMateri],
  )

  const persentase = useMemo(() => {
    const materi = daftarMateri.length
      ? Math.round((materiDibacaValid.length / daftarMateri.length) * 100)
      : 0
    const simulasi = Math.min(100, Math.round((data.simulasiDipakai / 3) * 100))
    const latihan = Math.min(100, Math.round((data.soalDikerjakan / 8) * 100))
    const essay = data.skor.some(
      (s) => s?.jenis === 'essay' || (s?.jenis === 'sesi' && s.essayDinilai),
    ) ? 100 : 0
    const keseluruhan = Math.round((materi + simulasi + latihan + essay) / 4)
    return { materi, simulasi, latihan, essay, keseluruhan }
  }, [data, daftarMateri.length, materiDibacaValid.length])

  const nilai = useMemo(
    () => ({
      ...data,
      materiDibaca: materiDibacaValid,
      totalMateri: daftarMateri.length,
      persentase,
      tandaiMateri,
      catatSimulasi,
      catatSoal,
      simpanSkor,
      resetProgress,
    }),
    [
      data,
      daftarMateri.length,
      materiDibacaValid,
      persentase,
      tandaiMateri,
      catatSimulasi,
      catatSoal,
      simpanSkor,
      resetProgress,
    ],
  )

  return <ProgressContext.Provider value={nilai}>{children}</ProgressContext.Provider>
}

export function useProgress() {
  const konteks = useContext(ProgressContext)
  if (!konteks) throw new Error('useProgress harus dipakai di dalam ProgressProvider')
  return konteks
}
